import { canPublishQuranContent } from '@/services/contentVerificationService';
import type { ChildProgress } from '@/types/progress';
import type { SurahContent } from '@/types/surah';

export interface MemorizationStep {
  id: 'listen' | 'repeat' | 'parent-check';
  title: string;
  guidance: string;
}

export interface MemorizationSession {
  surahNumber: number;
  title: string;
  canDisplayQuranText: boolean;
  safetyNote: string;
  masteryRequiresTeacher: boolean;
  previousSessions: number;
  parentChecks: number;
  steps: MemorizationStep[];
}

export interface MemorizationPracticeAttempt {
  listenedCount: number;
  repeatedCount: number;
  parentChecked: boolean;
}

export interface MemorizationPracticeReadiness {
  canSave: boolean;
  missingRequirements: string[];
  message: string;
}

const toPracticeCount = (count: number): number => Math.max(0, Math.round(count));

export const evaluateMemorizationPracticeAttempt = (
  attempt: MemorizationPracticeAttempt,
): MemorizationPracticeReadiness => {
  const missingRequirements = [
    ...(toPracticeCount(attempt.listenedCount) > 0 ? [] : ['Listen once']),
    ...(toPracticeCount(attempt.repeatedCount) > 0 ? [] : ['Repeat once']),
    ...(attempt.parentChecked ? [] : ['Parent listens today']),
  ];

  return {
    canSave: missingRequirements.length === 0,
    missingRequirements,
    message: missingRequirements.length === 0
      ? 'Ready to save supervised practice. Teacher review is still required for mastery.'
      : `${missingRequirements.join(', ')} before saving supervised practice.`,
  };
};

export const canRecordMemorizationPractice = (attempt: MemorizationPracticeAttempt): boolean =>
  evaluateMemorizationPracticeAttempt(attempt).canSave;

export const createMemorizationSession = (
  surah: SurahContent,
  progress: ChildProgress,
): MemorizationSession => {
  const state = progress.surahMemorization[surah.surahNumber];
  const canDisplayQuranText = canPublishQuranContent(surah);

  return {
    surahNumber: surah.surahNumber,
    title: surah.surahNameEnglish,
    canDisplayQuranText,
    safetyNote: canDisplayQuranText
      ? 'Use verified Quran text and licensed recitation. A qualified teacher should confirm memorization mastery.'
      : 'Quran text stays hidden until verified sources, licensed recitation, and qualified review are complete.',
    masteryRequiresTeacher: true,
    previousSessions: state?.sessions ?? 0,
    parentChecks: state?.parentChecks ?? 0,
    steps: [
      {
        id: 'listen',
        title: 'Listen carefully',
        guidance: 'Play the certified recitation when available, then pause quietly.',
      },
      {
        id: 'repeat',
        title: 'Repeat gently',
        guidance: 'Repeat after the audio without rushing. This is practice, not certification.',
      },
      {
        id: 'parent-check',
        title: 'Parent check',
        guidance: 'A parent listens for effort and calm focus. A qualified teacher confirms mastery.',
      },
    ],
  };
};
