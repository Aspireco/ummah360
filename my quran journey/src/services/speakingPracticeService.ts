export type SpeakingTargetType = 'letter' | 'word' | 'surah';
export type SpeakingSelfRating = 'hard' | 'okay' | 'easy';
export type SpeakingConfidenceBand = 'listen-first' | 'practice-recorded' | 'teacher-review';

export interface SpeakingPromptInput {
  targetType: SpeakingTargetType;
  targetId: string;
  displayText: string;
  audioKey?: string;
}

export interface SpeakingPrompt {
  targetType: SpeakingTargetType;
  targetId: string;
  displayText: string;
  audioKey?: string;
  safetyLabel: 'Practice sound only' | 'Teacher review required';
  instruction: string;
}

export interface SpeakingAttemptInput {
  targetType: SpeakingTargetType;
  targetId: string;
  listenedCount: number;
  repeatedCount: number;
  selfRating: SpeakingSelfRating;
}

export interface SpeakingFeedback {
  confidenceBand: SpeakingConfidenceBand;
  message: string;
  canCountForPractice: boolean;
  teacherReviewRecommended: boolean;
}

export const getSpeakingPracticeKey = (
  targetType: SpeakingTargetType,
  targetId: string,
): string => `${targetType}:${targetId}`;

export const createSpeakingPrompt = (input: SpeakingPromptInput): SpeakingPrompt => {
  const quranTarget = input.targetType === 'surah';

  return {
    ...input,
    safetyLabel: quranTarget ? 'Teacher review required' : 'Practice sound only',
    instruction: quranTarget
      ? 'Listen carefully, repeat gently, and ask a parent or teacher to review Quran recitation.'
      : 'Listen first, repeat slowly, then mark how the sound felt.',
  };
};

export const evaluateSpeakingAttempt = (input: SpeakingAttemptInput): SpeakingFeedback => {
  const quranTarget = input.targetType === 'surah';
  const listenedEnough = input.listenedCount > 0;
  const repeatedEnough = input.repeatedCount > 0;

  if (!listenedEnough || !repeatedEnough) {
    return {
      confidenceBand: 'listen-first',
      message: 'Listen once, then repeat slowly.',
      canCountForPractice: false,
      teacherReviewRecommended: quranTarget,
    };
  }

  if (quranTarget) {
    return {
      confidenceBand: 'teacher-review',
      message: 'Practice recorded. Quran recitation still needs parent or teacher review.',
      canCountForPractice: true,
      teacherReviewRecommended: true,
    };
  }

  return {
    confidenceBand: 'practice-recorded',
    message: input.selfRating === 'hard'
      ? 'Good effort. Keep this sound in review.'
      : 'Practice recorded. Keep listening and repeating.',
    canCountForPractice: true,
    teacherReviewRecommended: input.selfRating === 'hard',
  };
};
