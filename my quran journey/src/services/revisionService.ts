import { arabicLetters } from '@/data/arabicLetters';
import type { ChildProgress, ReviewState } from '@/types/progress';

export interface RevisionQueueItem {
  targetId: string;
  title: string;
  dueDate: string;
  strength: number;
}

export interface SurahRevisionQueueItem {
  surahNumber: number;
  title: string;
  dueDate: string;
  strength: number;
}

const intervalsByStrength = [1, 3, 7, 14, 30];

const toDateKey = (date: Date): string => date.toISOString().slice(0, 10);

const addDays = (date: Date, days: number): Date => {
  const nextDate = new Date(date);
  nextDate.setUTCDate(nextDate.getUTCDate() + days);
  return nextDate;
};

export const scheduleNextReview = (
  current: ReviewState | undefined,
  today = new Date(),
  correct = true,
): ReviewState => {
  const strength = correct ? Math.min((current?.strength ?? 0) + 1, intervalsByStrength.length) : 1;
  const interval = intervalsByStrength[strength - 1] ?? intervalsByStrength[intervalsByStrength.length - 1];

  return {
    strength,
    lastPracticedDate: toDateKey(today),
    dueDate: toDateKey(addDays(today, interval)),
  };
};

export const createRevisionQueue = (
  progress: ChildProgress,
  today = new Date(),
): RevisionQueueItem[] => {
  const todayKey = toDateKey(today);

  return Object.entries(progress.letterReview)
    .filter(([, review]) => review.dueDate <= todayKey)
    .map(([letterId, review]) => {
      const letter = arabicLetters.find((item) => item.id === letterId);

      return {
        targetId: letterId,
        title: letter ? `Review ${letter.nameEnglish}` : 'Review letter',
        dueDate: review.dueDate,
        strength: review.strength,
      };
    })
    .sort((left, right) => {
      if (left.dueDate !== right.dueDate) {
        return left.dueDate.localeCompare(right.dueDate);
      }

      return left.strength - right.strength;
    });
};

export const createSurahRevisionQueue = (
  progress: ChildProgress,
  today = new Date(),
): SurahRevisionQueueItem[] => {
  const todayKey = toDateKey(today);

  return Object.entries(progress.surahReview)
    .filter(([, review]) => review.dueDate <= todayKey)
    .map(([surahNumber, review]) => ({
      surahNumber: Number.parseInt(surahNumber, 10),
      title: `Review Surah ${surahNumber}`,
      dueDate: review.dueDate,
      strength: review.strength,
    }))
    .sort((left, right) => {
      if (left.dueDate !== right.dueDate) {
        return left.dueDate.localeCompare(right.dueDate);
      }

      return left.strength - right.strength;
    });
};
