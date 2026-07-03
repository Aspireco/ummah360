import { arabicLetters } from '@/data/arabicLetters';
import { getPriorityInsight } from '@/services/learningInsightService';
import { summarizeProgress } from '@/services/progressService';
import type { ChildProgress } from '@/types/progress';

export interface ParentProgressReport {
  childName: string;
  summaryLine: string;
  highlights: string[];
  nextFocus: string;
  parentAction: string;
}

export interface CertificateEligibility {
  eligible: boolean;
  title: string;
  reason: string;
}

export interface PrintableReportSection {
  heading: string;
  lines: string[];
}

export interface PrintableParentReport {
  title: string;
  generatedDate: string;
  childName: string;
  sections: PrintableReportSection[];
  certificateTitle: string;
  certificateStatus: string;
  footerNote: string;
  shareText: string;
}

export const createParentProgressReport = (progress: ChildProgress): ParentProgressReport => {
  const summary = summarizeProgress(progress);
  const childName = progress.profile?.displayName?.trim() || 'Learner';
  const remainingLetters = Math.max(arabicLetters.length - summary.learnedLetterCount, 0);
  const nextFocus = summary.learnedLetterCount >= 6
    ? 'letter forms and short vowel accuracy'
    : 'steady Arabic sounds and tracing confidence';

  return {
    childName,
    summaryLine: `${childName} has learned ${summary.learnedLetterCount} of ${arabicLetters.length} Arabic letters.`,
    highlights: [
      `${summary.learnedLetterCount} Arabic letters learned`,
      `${summary.practicedLetterCount} letters practiced`,
      `${summary.harakahPracticeCount} harakat practice attempts`,
      `${summary.gentleStreakDays} gentle practice days`,
      `${summary.quranReadinessSessionCount} Quran readiness sessions`,
      `${summary.memorizationSessionCount} supervised memorization sessions`,
      `${summary.parentCheckCount} parent Quran checks`,
    ],
    nextFocus,
    parentAction: remainingLetters > 0
      ? `Keep sessions short and review ${Math.min(remainingLetters, 3)} upcoming letters.`
      : 'Ask a qualified teacher to check fluency before moving deeper into Quran reading.',
  };
};

export const getCertificateEligibility = (progress: ChildProgress): CertificateEligibility => {
  if (progress.lettersLearned.length >= 6) {
    return {
      eligible: true,
      title: 'Arabic Foundation Certificate',
      reason: 'Completed the first Arabic letter foundation milestone.',
    };
  }

  return {
    eligible: false,
    title: 'Arabic Foundation Certificate',
    reason: `${Math.max(6 - progress.lettersLearned.length, 0)} more learned letters needed.`,
  };
};

export const createPrintableParentReport = (
  progress: ChildProgress,
  generatedAt = new Date(),
): PrintableParentReport => {
  const parentReport = createParentProgressReport(progress);
  const certificate = getCertificateEligibility(progress);
  const priorityInsight = getPriorityInsight(progress, generatedAt);
  const generatedDate = generatedAt.toISOString().slice(0, 10);
  const quranGuidance = progress.quranReadiness.sessions + Object.keys(progress.surahMemorization).length > 0
    ? 'Continue Quran practice with parent supervision and qualified Quran teacher review before marking mastery.'
    : 'Begin with Quran adab and listening readiness before any sacred-text practice.';
  const sections: PrintableReportSection[] = [
    {
      heading: 'Learning snapshot',
      lines: [
        parentReport.summaryLine,
        ...parentReport.highlights,
      ],
    },
    {
      heading: 'Next focus',
      lines: [
        parentReport.nextFocus,
        parentReport.parentAction,
      ],
    },
    {
      heading: 'Priority insight',
      lines: priorityInsight
        ? [
          priorityInsight.title,
          priorityInsight.detail,
          priorityInsight.action,
        ]
        : ['Keep the next session short, warm, and consistent.'],
    },
    {
      heading: 'Quran care note',
      lines: [
        quranGuidance,
        'No Quran text, recordings, or contact details are included.',
      ],
    },
  ];
  const certificateStatus = certificate.eligible ? 'Ready to print' : certificate.reason;

  return {
    title: `${parentReport.childName}'s Quran Garden progress report`,
    generatedDate,
    childName: parentReport.childName,
    sections,
    certificateTitle: certificate.title,
    certificateStatus,
    footerNote: 'For parent or teacher discussion. Not a religious certification.',
    shareText: [
      `${parentReport.childName}'s Quran Garden progress report`,
      `Generated ${generatedDate}`,
      parentReport.summaryLine,
      `Certificate: ${certificate.title} - ${certificateStatus}`,
      'No Quran text, recordings, or contact details are included.',
    ].join('\n'),
  };
};
