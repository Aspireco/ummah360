import type { ChildProgress } from '@/types/progress';

export type LetterMasteryStatus = 'new' | 'learning' | 'review_due' | 'strengthening';

export interface LetterMastery {
  letterId: string;
  status: LetterMasteryStatus;
  strength: number;
  dueDate?: string;
}

const toDateKey = (date: Date): string => date.toISOString().slice(0, 10);

export const getLetterMasteryStatus = (
  progress: ChildProgress,
  letterId: string,
  today = new Date(),
): LetterMastery => {
  const review = progress.letterReview[letterId];

  if (!progress.lettersLearned.includes(letterId) && !review) {
    return {
      letterId,
      status: 'new',
      strength: 0,
    };
  }

  if (!review) {
    return {
      letterId,
      status: 'learning',
      strength: 0,
    };
  }

  if (review.dueDate <= toDateKey(today)) {
    return {
      letterId,
      status: 'review_due',
      strength: review.strength,
      dueDate: review.dueDate,
    };
  }

  return {
    letterId,
    status: 'strengthening',
    strength: review.strength,
    dueDate: review.dueDate,
  };
};
