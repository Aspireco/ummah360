import type { ChildProgress } from '@/types/progress';

export interface MilestoneBadge {
  id: string;
  title: string;
  description: string;
  tone: 'practice' | 'care' | 'mastery';
}

export interface MilestoneBadgeStatus extends MilestoneBadge {
  earned: boolean;
  progressLabel: string;
  guidance: string;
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

const toBadgeStatus = (badge: MilestoneBadge, progress: ChildProgress): MilestoneBadgeStatus => {
  if (badge.id === 'first-five-letters') {
    const learnedCount = Math.min(progress.lettersLearned.length, 5);
    return {
      ...badge,
      earned: progress.lettersLearned.length >= 5,
      progressLabel: `${learnedCount}/5 letters`,
      guidance: progress.lettersLearned.length >= 5
        ? 'Earned through steady Arabic practice.'
        : 'Learn five Arabic letters to light this badge.',
    };
  }

  if (badge.id === 'steady-practice') {
    const streakCount = Math.min(progress.gentleStreakDays, 3);
    return {
      ...badge,
      earned: progress.gentleStreakDays >= 3,
      progressLabel: `${streakCount}/3 gentle days`,
      guidance: progress.gentleStreakDays >= 3
        ? 'Earned by returning without pressure.'
        : 'Come back for short sessions on three days.',
    };
  }

  if (badge.id === 'quran-readiness-care') {
    return {
      ...badge,
      earned: progress.quranReadiness.sessions > 0,
      progressLabel: progress.quranReadiness.sessions > 0 ? 'Readiness practiced' : 'Not started',
      guidance: progress.quranReadiness.sessions > 0
        ? 'Earned with parent-aware Quran readiness practice.'
        : 'Practice Quran readiness with a parent nearby.',
    };
  }

  return {
    ...badge,
    earned: false,
    progressLabel: 'Not started',
    guidance: 'Keep practicing calmly.',
  };
};

export const getMilestoneBadgeStatuses = (progress: ChildProgress): MilestoneBadgeStatus[] =>
  badgeCatalog.map((badge) => toBadgeStatus(badge, progress));

export const getEarnedMilestoneBadges = (progress: ChildProgress): MilestoneBadge[] =>
  getMilestoneBadgeStatuses(progress)
    .filter((badge) => badge.earned)
    .map(({ earned, progressLabel, guidance, ...badge }) => badge);
