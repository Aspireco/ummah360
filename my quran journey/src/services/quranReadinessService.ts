import type { ChildProgress } from '@/types/progress';

export type QuranReadinessStepId = 'adab' | 'listen' | 'repeat' | 'parent-check';

export interface QuranReadinessStep {
  id: QuranReadinessStepId;
  title: string;
  guidance: string;
}

export interface QuranReadinessSession {
  sacredTextHidden: boolean;
  teacherReviewRequired: boolean;
  rewardTone: 'respectful';
  previousSessions: number;
  parentChecks: number;
  safetyNote: string;
  steps: QuranReadinessStep[];
}

export interface QuranReadinessPracticeAttempt {
  adabReady: boolean;
  listened: boolean;
  repeated: boolean;
  parentChecked: boolean;
}

export interface QuranReadinessPracticeReadiness {
  canSave: boolean;
  missingRequirements: string[];
  message: string;
}

export const evaluateQuranReadinessPracticeAttempt = (
  attempt: QuranReadinessPracticeAttempt,
): QuranReadinessPracticeReadiness => {
  const missingRequirements = [
    ...(attempt.adabReady ? [] : ['Prepare with adab']),
    ...(attempt.listened ? [] : ['Listen calmly']),
    ...(attempt.repeated ? [] : ['Repeat gently']),
    ...(attempt.parentChecked ? [] : ['Parent checks today']),
  ];

  return {
    canSave: missingRequirements.length === 0,
    missingRequirements,
    message: missingRequirements.length === 0
      ? 'Ready to save Quran readiness practice. Teacher review is still required for recitation accuracy.'
      : `${missingRequirements.join(', ')} before saving Quran readiness practice.`,
  };
};

export const canRecordQuranReadinessPractice = (attempt: QuranReadinessPracticeAttempt): boolean =>
  evaluateQuranReadinessPracticeAttempt(attempt).canSave;

export const createQuranReadinessSession = (progress: ChildProgress): QuranReadinessSession => ({
  sacredTextHidden: true,
  teacherReviewRequired: true,
  rewardTone: 'respectful',
  previousSessions: progress.quranReadiness.sessions,
  parentChecks: progress.quranReadiness.parentChecks,
  safetyNote: 'Quran text and recitation stay hidden until verified sources, licensed audio, and qualified review are complete.',
  steps: [
    {
      id: 'adab',
      title: 'Prepare with adab',
      guidance: 'Sit calmly, keep the device steady, and begin with parent guidance.',
    },
    {
      id: 'listen',
      title: 'Listen quietly',
      guidance: 'Listen to the teacher-approved recitation when it is available, then pause before repeating.',
    },
    {
      id: 'repeat',
      title: 'Repeat gently',
      guidance: 'Repeat slowly in practice mode. This helps readiness, not certification.',
    },
    {
      id: 'parent-check',
      title: 'Parent check',
      guidance: 'A parent confirms calm focus. A qualified teacher confirms Quran recitation accuracy.',
    },
  ],
});
