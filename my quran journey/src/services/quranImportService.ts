import { createQuranReleaseChecklist } from '@/services/quranReleaseService';
import type { SurahContent } from '@/types/surah';

export type QuranReviewerRole = 'quran_teacher' | 'scholar' | 'curriculum_reviewer';

export interface QuranContentSource {
  sourceName: string;
  sourceReference: string;
  checksum: string;
  licenseNote: string;
  sourceUrl?: string;
}

export interface QuranContentReviewer {
  name: string;
  role: QuranReviewerRole;
  reviewedDate: string;
}

export interface QuranContentBundle {
  source: QuranContentSource;
  reviewers: QuranContentReviewer[];
  surahs: SurahContent[];
  audioLicenseNote: string;
}

export interface QuranImportRequirement {
  id: string;
  label: string;
  description: string;
  required: boolean;
}

export interface QuranImportValidationResult {
  readyForRelease: boolean;
  blockers: string[];
  warnings: string[];
  surahCount: number;
  ayahCount: number;
  qualifiedReviewerCount: number;
}

export interface QuranReviewManifest {
  readyForRelease: boolean;
  source: QuranContentSource;
  reviewerNames: string[];
  qualifiedReviewerCount: number;
  surahCount: number;
  ayahCount: number;
  blockers: string[];
  warnings: string[];
}

export interface QuranImportValidationReport {
  exitCode: 0 | 1;
  lines: string[];
}

export interface QuranImportReportInput {
  sourceLabel: string;
  validation: QuranImportValidationResult;
}

const qualifiedReviewerRoles: QuranReviewerRole[] = ['quran_teacher', 'scholar'];

const hasText = (value: string | undefined): boolean => Boolean(value?.trim());
const matchesText = (actual: string | undefined, expected: string): boolean => actual?.trim() === expected.trim();
const isSha256Checksum = (value: string): boolean => /^sha256:[a-f0-9]{64}$/i.test(value.trim());
const isIsoDate = (value: string): boolean => {
  const trimmed = value.trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return false;
  }

  const parsed = new Date(`${trimmed}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === trimmed;
};

const isQualifiedReviewer = (reviewer: QuranContentReviewer): boolean =>
  qualifiedReviewerRoles.includes(reviewer.role) &&
  hasText(reviewer.name) &&
  hasText(reviewer.reviewedDate) &&
  isIsoDate(reviewer.reviewedDate);

export const getQuranImportRequirements = (): QuranImportRequirement[] => [
  {
    id: 'verified-source',
    label: 'Verified Mushaf source',
    description: 'Import Quran text only from an approved source package with source name and reference.',
    required: true,
  },
  {
    id: 'source-checksum',
    label: 'Source checksum',
    description: 'Store a checksum for the exact imported source package so releases can be audited.',
    required: true,
  },
  {
    id: 'qualified-reviewer',
    label: 'Qualified Quran reviewer',
    description: 'Require review metadata from at least one qualified Quran teacher or scholar.',
    required: true,
  },
  {
    id: 'ayah-review',
    label: 'Ayah-level verification',
    description: 'Every ayah must carry verified source metadata and a verified review status.',
    required: true,
  },
  {
    id: 'audio-license',
    label: 'Certified recitation audio license',
    description: 'Production Quran lessons need licensed, accurate recitation audio references.',
    required: true,
  },
];

export const validateQuranContentBundle = (
  bundle: QuranContentBundle,
): QuranImportValidationResult => {
  const blockers: string[] = [];
  const warnings: string[] = [];
  const qualifiedReviewerCount = bundle.reviewers.filter(isQualifiedReviewer).length;
  const ayahCount = bundle.surahs.reduce((sum, surah) => sum + surah.ayahs.length, 0);

  if (!hasText(bundle.source.sourceName)) {
    blockers.push('Verified Mushaf source name is required.');
  }

  if (!hasText(bundle.source.sourceReference)) {
    blockers.push('Verified Mushaf source reference is required.');
  }

  if (!hasText(bundle.source.checksum)) {
    blockers.push('Bundle source checksum is required.');
  } else if (!isSha256Checksum(bundle.source.checksum)) {
    blockers.push('Bundle source checksum must be a sha256 checksum in the form sha256:<64 hex characters>.');
  }

  if (!hasText(bundle.source.licenseNote)) {
    blockers.push('Quran text source license note is required.');
  }

  if (qualifiedReviewerCount === 0) {
    blockers.push('At least one qualified Quran reviewer is required.');
  }

  if (bundle.reviewers.some((reviewer) => !hasText(reviewer.name) || !hasText(reviewer.reviewedDate))) {
    blockers.push('Every reviewer entry must include name and review date.');
  }

  bundle.reviewers.forEach((reviewer) => {
    if (hasText(reviewer.reviewedDate) && !isIsoDate(reviewer.reviewedDate)) {
      blockers.push(`Reviewer ${reviewer.name.trim() || 'entry'} review date must use YYYY-MM-DD.`);
    }
  });

  if (!hasText(bundle.audioLicenseNote)) {
    blockers.push('Certified recitation audio license is required.');
  }

  if (bundle.surahs.length === 0) {
    blockers.push('At least one surah must be included in the import bundle.');
  }

  bundle.surahs.forEach((surah) => {
    const checklist = createQuranReleaseChecklist(surah);
    const sourceName = bundle.source.sourceName;
    const sourceReference = bundle.source.sourceReference;

    if (
      !matchesText(surah.verification.sourceName, sourceName) ||
      !matchesText(surah.verification.sourceReference, sourceReference)
    ) {
      blockers.push(`Surah ${surah.surahNumber}: surah source metadata must match the bundle source.`);
    }

    if (hasText(surah.verification.verifiedDate) && !isIsoDate(surah.verification.verifiedDate)) {
      blockers.push(`Surah ${surah.surahNumber}: verification date must use YYYY-MM-DD.`);
    }

    const hasContiguousAyahNumbers = surah.ayahs.every((ayah, index) => ayah.ayahNumber === index + 1);
    if (!hasContiguousAyahNumbers) {
      blockers.push(`Surah ${surah.surahNumber}: ayah numbers must be contiguous from 1.`);
    }

    surah.ayahs.forEach((ayah) => {
      const expectedAudioKey = `surahs/${surah.surahNumber}/${ayah.ayahNumber.toString().padStart(3, '0')}`;

      if (
        !matchesText(ayah.verifiedSource.sourceName, sourceName) ||
        !matchesText(ayah.verifiedSource.sourceReference, sourceReference)
      ) {
        blockers.push(`Surah ${surah.surahNumber} ayah ${ayah.ayahNumber}: ayah source metadata must match the bundle source.`);
      }

      if (hasText(ayah.audioKey) && ayah.audioKey !== expectedAudioKey) {
        blockers.push(`Surah ${surah.surahNumber} ayah ${ayah.ayahNumber}: audio key must be ${expectedAudioKey}.`);
      }
    });

    checklist.blockers.forEach((blocker) => {
      blockers.push(`Surah ${surah.surahNumber}: ${blocker}`);
    });

    checklist.warnings.forEach((warning) => {
      warnings.push(`Surah ${surah.surahNumber}: ${warning}`);
    });
  });

  const uniqueBlockers = Array.from(new Set(blockers));

  return {
    readyForRelease: uniqueBlockers.length === 0,
    blockers: uniqueBlockers,
    warnings: Array.from(new Set(warnings)),
    surahCount: bundle.surahs.length,
    ayahCount,
    qualifiedReviewerCount,
  };
};

export const createReviewManifestFromBundle = (bundle: QuranContentBundle): QuranReviewManifest => {
  const validation = validateQuranContentBundle(bundle);

  return {
    readyForRelease: validation.readyForRelease,
    source: bundle.source,
    reviewerNames: bundle.reviewers.map((reviewer) => reviewer.name).filter(hasText),
    qualifiedReviewerCount: validation.qualifiedReviewerCount,
    surahCount: validation.surahCount,
    ayahCount: validation.ayahCount,
    blockers: validation.blockers,
    warnings: validation.warnings,
  };
};

export const formatQuranImportValidationReport = ({
  sourceLabel,
  validation,
}: QuranImportReportInput): QuranImportValidationReport => {
  const lines = [
    `Quran bundle: ${sourceLabel}`,
    `Surahs: ${validation.surahCount}`,
    `Ayahs: ${validation.ayahCount}`,
    `Qualified reviewers: ${validation.qualifiedReviewerCount}`,
  ];

  if (validation.readyForRelease) {
    lines.push('Status: ready for release review');
  } else {
    lines.push('Status: blocked');
  }

  validation.blockers.forEach((blocker) => {
    lines.push(`BLOCKER: ${blocker}`);
  });

  validation.warnings.forEach((warning) => {
    lines.push(`WARNING: ${warning}`);
  });

  return {
    exitCode: validation.readyForRelease ? 0 : 1,
    lines,
  };
};
