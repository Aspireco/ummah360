import type { ChildProgress } from '@/types/progress';

export interface MilestoneBadge {
  id: string;
  title: string;
  description: string;
  tone: 'practice' | 'care' | 'mastery';
}

const badgeCatalog: MilestoneBadge[] = [
  {
    id: 'first-five-letters',
    title: 'Five letter lights',
    description: 'Learned five Arabic letters with steady practice.',
    tone: 'mastery',
  },
  {
    id: 'steady-practice',
    title: 'Steady practice',
    description: 'Returned for three gentle practice days.',
    tone: 'practice',
  },
  {
    id: 'quran-readiness-care',
    title: 'Careful listener',
    description: 'Practiced Quran readiness with care and parent awareness.',
    tone: 'care',
  },
];

export const getEarnedMilestoneBadges = (progress: ChildProgress): MilestoneBadge[] =>
  badgeCatalog.filter((badge) => {
    if (badge.id === 'first-five-letters') {
      return progress.lettersLearned.length >= 5;
    }

    if (badge.id === 'steady-practice') {
      return progress.gentleStreakDays >= 3;
    }

    if (badge.id === 'quran-readiness-care') {
      return Object.values(progress.surahsPracticed).some((count) => count > 0);
    }

    return false;
  });
