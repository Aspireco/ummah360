import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PlacementResult } from '@/services/learningPlanService';
import { canRecordMemorizationPractice } from '@/services/memorizationService';
import { canRecordQuranReadinessPractice } from '@/services/quranReadinessService';
import { scheduleNextReview } from '@/services/revisionService';
import { getSpeakingPracticeKey, type SpeakingFeedback, type SpeakingTargetType } from '@/services/speakingPracticeService';
import type {
  ChildProfile,
  ChildProgress,
  GuideId,
  ProgressSettings,
  ProgressSummary,
} from '@/types/progress';

const STORAGE_KEY = 'quranGarden.progress.v2';

export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export interface DailyGoalOption {
  minutes: number;
  label: string;
  selected: boolean;
}

const defaultSettings: ProgressSettings = {
  language: 'en',
  audioEnabled: true,
  transliterationEnabled: true,
  reduceSoundEffects: false,
  analyticsEnabled: false,
  readingSupportEnabled: false,
  reminderEnabled: false,
  reminderTime: '18:00',
  reminderDays: ['mon', 'tue', 'wed', 'thu', 'fri'],
};

const defaultQuranReadiness = {
  sessions: 0,
  listenedCount: 0,
  repeatedCount: 0,
  parentChecks: 0,
  teacherReviewRequired: true,
};

const dailyGoalPresets = [5, 7, 10, 15];

const normalizeDailyGoalMinutes = (minutes = 7): number => Math.min(Math.max(Math.round(minutes), 5), 15);

export const createDefaultProgress = (): ChildProgress => ({
  onboarding: {
    parentComplete: false,
    childComplete: false,
    placementComplete: false,
  },
  lettersLearned: [],
  lettersPracticed: [],
  letterReview: {},
  surahReview: {},
  speakingPractice: {},
  surahMemorization: {},
  quranReadiness: defaultQuranReadiness,
  harakahPractice: {},
  dailySessionsCompleted: {},
  gamesCompleted: {},
  starsEarned: 0,
  flowersEarned: 0,
  lanternBadges: [],
  surahsPracticed: {},
  harakatUnlocked: ['fatha', 'kasra', 'damma'],
  gentleStreakDays: 0,
  settings: defaultSettings,
});

const unique = (items: string[]): string[] => Array.from(new Set(items));

export const getDailyGoalOptions = (progress: ChildProgress): DailyGoalOption[] => {
  const selectedMinutes = normalizeDailyGoalMinutes(progress.profile?.dailyGoalMinutes);
  const options = Array.from(new Set([...dailyGoalPresets, selectedMinutes])).sort((left, right) => left - right);

  return options.map((minutes) => ({
    minutes,
    label: `${minutes} min`,
    selected: minutes === selectedMinutes,
  }));
};

const touchPracticeDate = (progress: ChildProgress, today = new Date()): ChildProgress => {
  const todayKey = today.toISOString().slice(0, 10);

  if (progress.lastPracticeDate === todayKey) {
    return progress;
  }

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);

  return {
    ...progress,
    gentleStreakDays: progress.lastPracticeDate === yesterdayKey ? progress.gentleStreakDays + 1 : 1,
    lastPracticeDate: todayKey,
  };
};

export const loadProgress = async (
  storage: StorageAdapter = AsyncStorage,
): Promise<ChildProgress> => {
  const raw = await storage.getItem(STORAGE_KEY);

  if (!raw) {
    return createDefaultProgress();
  }

  try {
    const parsed = JSON.parse(raw) as Partial<ChildProgress>;
    return {
      ...createDefaultProgress(),
      ...parsed,
      onboarding: {
        ...createDefaultProgress().onboarding,
        ...(parsed.onboarding ?? {}),
      },
      lettersLearned: unique(parsed.lettersLearned ?? []),
      lettersPracticed: unique(parsed.lettersPracticed ?? []),
      letterReview: parsed.letterReview ?? {},
      surahReview: parsed.surahReview ?? {},
      speakingPractice: parsed.speakingPractice ?? {},
      surahMemorization: parsed.surahMemorization ?? {},
      quranReadiness: {
        ...defaultQuranReadiness,
        ...(parsed.quranReadiness ?? {}),
      },
      harakahPractice: parsed.harakahPractice ?? {},
      dailySessionsCompleted: parsed.dailySessionsCompleted ?? {},
      lanternBadges: unique(parsed.lanternBadges ?? []),
      harakatUnlocked: unique(parsed.harakatUnlocked ?? ['fatha', 'kasra', 'damma']),
      settings: {
        ...defaultSettings,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return createDefaultProgress();
  }
};

export const saveProgress = async (
  progress: ChildProgress,
  storage: StorageAdapter = AsyncStorage,
): Promise<void> => {
  await storage.setItem(STORAGE_KEY, JSON.stringify(progress));
};

export const resetProgress = async (storage: StorageAdapter = AsyncStorage): Promise<ChildProgress> => {
  await storage.removeItem(STORAGE_KEY);
  return createDefaultProgress();
};

export const markLetterLearned = (
  progress: ChildProgress,
  letterId: string,
  today = new Date(),
): ChildProgress =>
  touchPracticeDate({
    ...progress,
    lettersLearned: unique([...progress.lettersLearned, letterId]),
    lettersPracticed: unique([...progress.lettersPracticed, letterId]),
    letterReview: {
      ...progress.letterReview,
      [letterId]: scheduleNextReview(progress.letterReview[letterId], today, true),
    },
    starsEarned: progress.lettersLearned.includes(letterId)
      ? progress.starsEarned
      : progress.starsEarned + 1,
  }, today);

export const markLetterPracticed = (
  progress: ChildProgress,
  letterId: string,
  today = new Date(),
  correct = true,
): ChildProgress =>
  touchPracticeDate({
    ...progress,
    lettersPracticed: unique([...progress.lettersPracticed, letterId]),
    letterReview: {
      ...progress.letterReview,
      [letterId]: scheduleNextReview(progress.letterReview[letterId], today, correct),
    },
    flowersEarned: progress.flowersEarned + 1,
  }, today);

export const recordGameCompleted = (progress: ChildProgress, gameId: string): ChildProgress =>
  touchPracticeDate({
    ...progress,
    gamesCompleted: {
      ...progress.gamesCompleted,
      [gameId]: (progress.gamesCompleted[gameId] ?? 0) + 1,
    },
    starsEarned: progress.starsEarned + 1,
  });

export const recordDailySessionCompleted = (
  progress: ChildProgress,
  today = new Date(),
): ChildProgress => {
  const todayKey = today.toISOString().slice(0, 10);

  return touchPracticeDate({
    ...progress,
    dailySessionsCompleted: {
      ...progress.dailySessionsCompleted,
      [todayKey]: (progress.dailySessionsCompleted[todayKey] ?? 0) + 1,
    },
    flowersEarned: progress.flowersEarned + 2,
  }, today);
};

export const markSurahPracticed = (
  progress: ChildProgress,
  surahNumber: number,
  today = new Date(),
  correct = true,
): ChildProgress =>
  touchPracticeDate({
    ...progress,
    surahsPracticed: {
      ...progress.surahsPracticed,
      [surahNumber]: (progress.surahsPracticed[surahNumber] ?? 0) + 1,
    },
    surahReview: {
      ...progress.surahReview,
      [surahNumber]: scheduleNextReview(progress.surahReview[surahNumber], today, correct),
    },
    starsEarned: progress.starsEarned + 1,
  }, today);

export const recordMemorizationPractice = (
  progress: ChildProgress,
  practice: {
    surahNumber: number;
    listenedCount: number;
    repeatedCount: number;
    parentChecked: boolean;
  },
  today = new Date(),
): ChildProgress => {
  const todayKey = today.toISOString().slice(0, 10);
  const current = progress.surahMemorization[practice.surahNumber];

  if (!canRecordMemorizationPractice(practice)) {
    return progress;
  }

  return touchPracticeDate({
    ...progress,
    surahsPracticed: {
      ...progress.surahsPracticed,
      [practice.surahNumber]: (progress.surahsPracticed[practice.surahNumber] ?? 0) + 1,
    },
    surahReview: {
      ...progress.surahReview,
      [practice.surahNumber]: scheduleNextReview(progress.surahReview[practice.surahNumber], today, true),
    },
    surahMemorization: {
      ...progress.surahMemorization,
      [practice.surahNumber]: {
        sessions: (current?.sessions ?? 0) + 1,
        listenedCount: (current?.listenedCount ?? 0) + Math.max(0, Math.round(practice.listenedCount)),
        repeatedCount: (current?.repeatedCount ?? 0) + Math.max(0, Math.round(practice.repeatedCount)),
        parentChecks: (current?.parentChecks ?? 0) + (practice.parentChecked ? 1 : 0),
        lastPracticedDate: todayKey,
        teacherReviewRequired: true,
      },
    },
    flowersEarned: progress.flowersEarned + (practice.parentChecked ? 2 : 1),
  }, today);
};

export const recordQuranReadinessPractice = (
  progress: ChildProgress,
  practice: {
    adabReady: boolean;
    listened: boolean;
    repeated: boolean;
    parentChecked: boolean;
  },
  today = new Date(),
): ChildProgress => {
  const todayKey = today.toISOString().slice(0, 10);

  if (!canRecordQuranReadinessPractice(practice)) {
    return progress;
  }

  return touchPracticeDate({
    ...progress,
    quranReadiness: {
      sessions: progress.quranReadiness.sessions + 1,
      listenedCount: progress.quranReadiness.listenedCount + (practice.listened ? 1 : 0),
      repeatedCount: progress.quranReadiness.repeatedCount + (practice.repeated ? 1 : 0),
      parentChecks: progress.quranReadiness.parentChecks + (practice.parentChecked ? 1 : 0),
      lastPracticedDate: todayKey,
      teacherReviewRequired: true,
    },
    flowersEarned: progress.flowersEarned + (practice.parentChecked ? 2 : 1),
  }, today);
};

export const getEligibleHarakat = (progress: ChildProgress): string[] => {
  const learnedCount = progress.lettersLearned.length;
  const eligible = ['fatha', 'kasra', 'damma'];

  if (learnedCount >= 6) {
    eligible.push('sukoon');
  }

  if (learnedCount >= 12) {
    eligible.push('shadda');
  }

  if (learnedCount >= 18) {
    eligible.push('tanween');
  }

  return eligible;
};

export const recordHarakahPractice = (
  progress: ChildProgress,
  harakahId: string,
  today = new Date(),
): ChildProgress => {
  const todayKey = today.toISOString().slice(0, 10);
  const current = progress.harakahPractice[harakahId];
  const eligibleHarakat = getEligibleHarakat(progress);

  return touchPracticeDate({
    ...progress,
    harakahPractice: {
      ...progress.harakahPractice,
      [harakahId]: {
        attempts: (current?.attempts ?? 0) + 1,
        lastPracticedDate: todayKey,
      },
    },
    harakatUnlocked: unique([...progress.harakatUnlocked, ...eligibleHarakat]),
    flowersEarned: progress.flowersEarned + 1,
  }, today);
};

export const recordSpeakingPractice = (
  progress: ChildProgress,
  attempt: {
    targetType: SpeakingTargetType;
    targetId: string;
    feedback: SpeakingFeedback;
  },
  today = new Date(),
): ChildProgress => {
  const key = getSpeakingPracticeKey(attempt.targetType, attempt.targetId);
  const current = progress.speakingPractice[key];

  if (!attempt.feedback.canCountForPractice) {
    return progress;
  }

  return touchPracticeDate({
    ...progress,
    speakingPractice: {
      ...progress.speakingPractice,
      [key]: {
        attempts: (current?.attempts ?? 0) + 1,
        countedAttempts: (current?.countedAttempts ?? 0) + (attempt.feedback.canCountForPractice ? 1 : 0),
        lastPracticedDate: today.toISOString().slice(0, 10),
        teacherReviewRecommended: Boolean(current?.teacherReviewRecommended || attempt.feedback.teacherReviewRecommended),
      },
    },
    flowersEarned: progress.flowersEarned + (attempt.feedback.canCountForPractice ? 1 : 0),
  }, today);
};

export const updateSettings = (
  progress: ChildProgress,
  settings: Partial<ProgressSettings>,
): ChildProgress => ({
  ...progress,
  settings: {
    ...progress.settings,
    ...settings,
  },
});

export const updateChildProfile = (
  progress: ChildProgress,
  profile: Partial<Pick<ChildProfile, 'displayName' | 'ageBand' | 'dailyGoalMinutes'>>,
): ChildProgress => {
  const currentProfile = progress.profile;
  const displayName = profile.displayName ?? currentProfile?.displayName ?? 'Learner';

  return {
    ...progress,
    profile: {
      displayName: displayName.trim() || 'Learner',
      ageBand: profile.ageBand ?? currentProfile?.ageBand ?? '7-9',
      dailyGoalMinutes: normalizeDailyGoalMinutes(profile.dailyGoalMinutes ?? currentProfile?.dailyGoalMinutes ?? 7),
      guideId: currentProfile?.guideId ?? 'noor-lantern',
      placementLevel: currentProfile?.placementLevel ?? 'seed',
      createdAt: currentProfile?.createdAt ?? new Date().toISOString(),
    },
  };
};

export const completeParentOnboarding = (progress: ChildProgress): ChildProgress => ({
  ...progress,
  onboarding: {
    ...progress.onboarding,
    parentComplete: true,
  },
});

export const completeChildOnboarding = (
  progress: ChildProgress,
  guideId: GuideId,
): ChildProgress => ({
  ...progress,
  profile: {
    ...(progress.profile ?? {
      displayName: 'Learner',
      ageBand: '7-9',
      dailyGoalMinutes: 7,
      placementLevel: 'seed',
      createdAt: new Date().toISOString(),
    }),
    guideId,
  },
  onboarding: {
    ...progress.onboarding,
    parentComplete: true,
    childComplete: true,
    completedAt: new Date().toISOString(),
  },
});

export const applyPlacementResult = (
  progress: ChildProgress,
  result: PlacementResult,
  today = new Date(),
): ChildProgress => {
  const masteredLetterIds = result.masteredLetterIds ?? [];
  const placementReview = masteredLetterIds.reduce<ChildProgress['letterReview']>((review, letterId) => ({
    ...review,
    [letterId]: review[letterId] ?? scheduleNextReview(undefined, today, true),
  }), progress.letterReview);

  return {
    ...progress,
    lettersLearned: unique([...progress.lettersLearned, ...masteredLetterIds]),
    lettersPracticed: unique([...progress.lettersPracticed, ...masteredLetterIds]),
    letterReview: placementReview,
    profile: {
      ...(progress.profile ?? {
        displayName: 'Learner',
        ageBand: '7-9',
        dailyGoalMinutes: 7,
        guideId: 'noor-lantern',
        createdAt: new Date().toISOString(),
      }),
      placementLevel: result.level,
    },
    onboarding: {
      ...progress.onboarding,
      parentComplete: true,
      childComplete: true,
      placementComplete: true,
      completedAt: progress.onboarding.completedAt ?? new Date().toISOString(),
    },
  };
};

export const summarizeProgress = (progress: ChildProgress): ProgressSummary => ({
  learnedLetterCount: progress.lettersLearned.length,
  practicedLetterCount: progress.lettersPracticed.length,
  gamesCompletedCount: Object.values(progress.gamesCompleted).reduce((sum, count) => sum + count, 0),
  starsEarned: progress.starsEarned,
  surahsPracticedCount: Object.keys(progress.surahsPracticed).length,
  harakatUnlockedCount: progress.harakatUnlocked.length,
  harakahPracticeCount: Object.values(progress.harakahPractice).reduce((sum, item) => sum + item.attempts, 0),
  memorizationSessionCount: Object.values(progress.surahMemorization).reduce((sum, item) => sum + item.sessions, 0),
  quranReadinessSessionCount: progress.quranReadiness.sessions,
  parentCheckCount: Object.values(progress.surahMemorization).reduce((sum, item) => sum + item.parentChecks, 0)
    + progress.quranReadiness.parentChecks,
  dailySessionCount: Object.values(progress.dailySessionsCompleted).reduce((sum, count) => sum + count, 0),
  gentleStreakDays: progress.gentleStreakDays,
});
