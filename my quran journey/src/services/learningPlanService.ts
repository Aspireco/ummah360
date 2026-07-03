import { arabicLetters } from '@/data/arabicLetters';
import { practiceWords } from '@/data/practiceWords';
import { createRevisionQueue } from '@/services/revisionService';
import type { ChildProgress } from '@/types/progress';

export type DailyPlanKind = 'arabic' | 'word-reading' | 'quran-readiness' | 'revision';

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
  masteredLetterIds: string[];
}

export const scorePlacement = (answers: PlacementAnswer[]): PlacementResult => {
  const correctCount = answers.filter((answer) => answer.correct).length;
  const totalCount = answers.length;
  const readerThreshold = Math.max(4, Math.ceil(totalCount * 0.75));
  const masteredLetterIds = answers
    .filter((answer) => answer.correct && answer.skillId.startsWith('letter-'))
    .map((answer) => answer.skillId.replace('letter-', ''))
    .filter((letterId) => arabicLetters.some((letter) => letter.id === letterId));

  if (totalCount > 0 && correctCount >= readerThreshold) {
    return {
      correctCount,
      totalCount,
      level: 'reader',
      recommendedStart: 'word-reading',
      masteredLetterIds,
    };
  }

  if (correctCount >= 3) {
    return {
      correctCount,
      totalCount,
      level: 'sprout',
      recommendedStart: 'letter-forms',
      masteredLetterIds,
    };
  }

  return {
    correctCount,
    totalCount,
    level: 'seed',
    recommendedStart: 'letters',
    masteredLetterIds,
  };
};

export const createDailyPlan = (progress: ChildProgress, today = new Date()): DailyPlan => {
  const readerPlacement = progress.profile?.placementLevel === 'reader';
  const nextLetter =
    arabicLetters.find((letter) => !progress.lettersLearned.includes(letter.id)) ?? arabicLetters[0];
  const dueReview = createRevisionQueue(progress, today)[0];
  const reviewLetterId = dueReview?.targetId ?? progress.lettersLearned[progress.lettersLearned.length - 1] ?? nextLetter.id;
  const firstPracticeWord = practiceWords[0];
  const arabicItem: DailyPlanItem = {
    id: `arabic-${nextLetter.id}`,
    kind: 'arabic',
    title: `Meet ${nextLetter.nameEnglish}`,
    subtitle: 'Hear it, say it, trace it, and find it.',
    targetId: nextLetter.id,
  };
  const wordReadingItem: DailyPlanItem = {
    id: `word-reading-${firstPracticeWord?.id ?? 'practice-word'}`,
    kind: 'word-reading',
    title: 'Read practice words',
    subtitle: 'Blend safe Arabic practice words before Quran text.',
    targetId: firstPracticeWord?.id,
  };
  const quranReadinessItem: DailyPlanItem = {
    id: 'quran-readiness',
    kind: 'quran-readiness',
    title: 'Quran readiness',
    subtitle: progress.lettersLearned.length >= 6
      ? 'Practice careful listening before surah work.'
      : 'Build letter sounds before ayah practice.',
  };
  const revisionItem: DailyPlanItem = {
    id: `revision-${reviewLetterId}`,
    kind: 'revision',
    title: dueReview?.title ?? 'Gentle review',
    subtitle: dueReview ? 'This sound is due today. Review it before new material.' : 'Bring back one sound before it fades.',
    targetId: reviewLetterId,
  };

  return {
    greetingName: progress.profile?.displayName?.trim() || 'learner',
    goalMinutes: progress.profile?.dailyGoalMinutes ?? 7,
    items: dueReview
      ? [revisionItem, readerPlacement ? wordReadingItem : arabicItem, quranReadinessItem]
      : [readerPlacement ? wordReadingItem : arabicItem, quranReadinessItem, revisionItem],
  };
};
