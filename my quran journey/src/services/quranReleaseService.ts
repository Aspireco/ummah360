import { canPublishQuranContent } from '@/services/contentVerificationService';
import type { SurahContent } from '@/types/surah';

export interface QuranReleaseChecklist {
  canRelease: boolean;
  blockers: string[];
  warnings: string[];
}

export const createQuranReleaseChecklist = (surah: SurahContent): QuranReleaseChecklist => {
  const blockers: string[] = [];
  const warnings: string[] = [];

  if (surah.verification.status !== 'verified') {
    blockers.push('Surah verification status is not verified.');
  }

  if (!surah.verification.sourceName.trim() || !surah.verification.sourceReference?.trim()) {
    blockers.push('Verified Mushaf source metadata is missing.');
  }

  if (!surah.verification.verifiedBy.trim() || !surah.verification.verifiedDate.trim()) {
    blockers.push('Qualified reviewer metadata is missing.');
  }

  if (surah.ayahs.length === 0) {
    blockers.push('Ayah text has not been imported.');
  }

  surah.ayahs.forEach((ayah) => {
    if (ayah.reviewStatus !== 'verified') {
      blockers.push(`Ayah ${ayah.ayahNumber} has not been reviewed.`);
    }

    if (!ayah.verifiedSource.sourceName.trim()) {
      blockers.push(`Ayah ${ayah.ayahNumber} is missing verified source metadata.`);
    }

    if (!ayah.audioKey && !ayah.audioUrl) {
      warnings.push(`Ayah ${ayah.ayahNumber} has no linked certified recitation audio.`);
    }
  });

  return {
    canRelease: blockers.length === 0 && canPublishQuranContent(surah),
    blockers: Array.from(new Set(blockers)),
    warnings: Array.from(new Set(warnings)),
  };
};
