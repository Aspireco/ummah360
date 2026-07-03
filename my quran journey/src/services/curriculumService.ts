import type { AgeBand, ChildProgress } from '@/types/progress';

export interface CurriculumStage {
  id: string;
  title: string;
  objective: string;
  mastery: string;
}

export interface CurriculumPlan {
  ageBand: AgeBand;
  arabicStage: CurriculumStage;
  quranStage: CurriculumStage;
  weeklyBalance: {
    arabicMinutes: number;
    quranMinutes: number;
    reviewMinutes: number;
  };
}

const arabicStages: Record<'seed' | 'sprout' | 'reader', CurriculumStage> = {
  seed: {
    id: 'letters',
    title: 'Arabic letter garden',
    objective: 'Recognize core letters, hear their sounds, and trace large forms.',
    mastery: 'Three correct recalls across separate sessions.',
  },
  sprout: {
    id: 'letter-forms',
    title: 'Letter forms and harakat',
    objective: 'Read isolated, beginning, middle, and ending forms with fatha, kasra, and damma.',
    mastery: 'Match forms and short vowels with at least 85% accuracy.',
  },
  reader: {
    id: 'word-reading',
    title: 'First Quran-ready words',
    objective: 'Blend short Arabic words and build right-to-left fluency.',
    mastery: 'Read familiar CVC words without picture prompts.',
  },
};

const quranReadinessStage: CurriculumStage = {
  id: 'quran-readiness',
  title: 'Quran readiness',
  objective: 'Practice adab, listening posture, careful repetition, and prerequisite sounds.',
  mastery: 'Parent or teacher confirms calm listening and accurate repeat-after-me practice.',
};

const weeklyBalanceByAge: Record<AgeBand, CurriculumPlan['weeklyBalance']> = {
  '4-6': {
    arabicMinutes: 30,
    quranMinutes: 15,
    reviewMinutes: 10,
  },
  '7-9': {
    arabicMinutes: 45,
    quranMinutes: 25,
    reviewMinutes: 15,
  },
  '10-12': {
    arabicMinutes: 55,
    quranMinutes: 35,
    reviewMinutes: 20,
  },
};

export const getCurriculumPlan = (progress: ChildProgress): CurriculumPlan => {
  const ageBand = progress.profile?.ageBand ?? '7-9';
  const placementLevel = progress.profile?.placementLevel ?? 'seed';

  return {
    ageBand,
    arabicStage: arabicStages[placementLevel],
    quranStage: quranReadinessStage,
    weeklyBalance: weeklyBalanceByAge[ageBand],
  };
};
