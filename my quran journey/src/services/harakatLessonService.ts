import { arabicLetters, harakat } from '@/data/arabicLetters';
import { getEligibleHarakat } from '@/services/progressService';
import type { ChildProgress } from '@/types/progress';
import type { Harakah } from '@/types/letter';

export interface HarakahExample {
  letterId: string;
  letterName: string;
  display: string;
}

export interface HarakatLessonPlan {
  unlocked: Harakah[];
  locked: Harakah[];
  target: Harakah;
  examples: HarakahExample[];
  masteryNote: string;
}

const exampleLetters = ['ba', 'ta', 'meem'];

export const createHarakatLessonPlan = (progress: ChildProgress): HarakatLessonPlan => {
  const eligibleIds = new Set(getEligibleHarakat(progress));
  const unlocked = harakat.filter((item) => eligibleIds.has(item.id));
  const locked = harakat.filter((item) => !eligibleIds.has(item.id));
  const target =
    unlocked.find((item) => !progress.harakahPractice[item.id]) ??
    unlocked[0] ??
    harakat[0];
  const examples = exampleLetters.map((letterId) => {
    const letter = arabicLetters.find((item) => item.id === letterId) ?? arabicLetters[0];

    return {
      letterId: letter.id,
      letterName: letter.nameEnglish,
      display: `${letter.arabic}${target.mark}`,
    };
  });

  return {
    unlocked,
    locked,
    target,
    examples,
    masteryNote: 'Read the mark slowly with a known letter before using it in Quran-ready words.',
  };
};
