import { arabicLetters } from '@/data/arabicLetters';
import { createRevisionQueue } from '@/services/revisionService';
import type { ChildProgress } from '@/types/progress';

export type DailyPlanKind = 'arabic' | 'quran-readiness' | 'revision';

export interface DailyPlanItem {
  id: string;
  kind: DailyPlanKind;
  title: string;
  subtitle: string;
  targetId?: string;
}

export interface DailyPlan {
  greetingName: string;
  goalMinutes: number;
  items: DailyPlanItem[];
}

export interface PlacementAnswer {
  skillId: string;
  correct: boolean;
}

export interface PlacementResult {
  correctCount: number;
  totalCount: number;
  level: 'seed' | 'sprout' | 'reader';
  recommendedStart: 'letters' | 'letter-forms' | 'word-reading';
}

export const scorePlacement = (answers: PlacementAnswer[]): PlacementResult => {
  const correctCount = answers.filter((answer) => answer.correct).length;
  const totalCount = answers.length;

  if (correctCount >= 6) {
    return {
      correctCount,
      totalCount,
      level: 'reader',
      recommendedStart: 'word-reading',
    };
  }

  if (correctCount >= 3) {
    return {
      correctCount,
      totalCount,
      level: 'sprout',
      recommendedStart: 'letter-forms',
    };
  }

  return {
    correctCount,
    totalCount,
    level: 'seed',
    recommendedStart: 'letters',
  };
};

export const createDailyPlan = (progress: ChildProgress): DailyPlan => {
  const nextLetter =
    arabicLetters.find((letter) => !progress.lettersLearned.includes(letter.id)) ?? arabicLetters[0];
  const dueReview = createRevisionQueue(progress)[0];
  const reviewLetterId = dueReview?.targetId ?? progress.lettersLearned[progress.lettersLearned.length - 1] ?? nextLetter.id;

  return {
    greetingName: progress.profile?.displayName?.trim() || 'learner',
    goalMinutes: progress.profile?.dailyGoalMinutes ?? 7,
    items: [
      {
        id: `arabic-${nextLetter.id}`,
        kind: 'arabic',
        title: `Meet ${nextLetter.nameEnglish}`,
        subtitle: 'Hear it, say it, trace it, and find it.',
        targetId: nextLetter.id,
      },
      {
        id: 'quran-readiness',
        kind: 'quran-readiness',
        title: 'Quran readiness',
        subtitle: progress.lettersLearned.length >= 6
          ? 'Practice careful listening before surah work.'
          : 'Build letter sounds before ayah practice.',
      },
      {
        id: `revision-${reviewLetterId}`,
        kind: 'revision',
        title: dueReview?.title ?? 'Gentle review',
        subtitle: dueReview ? 'This sound is due today.' : 'Bring back one sound before it fades.',
        targetId: reviewLetterId,
      },
    ],
  };
};
