import { arabicLetters } from '@/data/arabicLetters';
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
      `${summary.surahsPracticedCount} Quran readiness items practiced`,
      `${summary.memorizationSessionCount} supervised memorization sessions`,
      `${summary.parentCheckCount} parent memorization checks`,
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
