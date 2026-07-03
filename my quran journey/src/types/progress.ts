export type UiLanguage = 'en' | 'ar' | 'bilingual';
export type AgeBand = '4-6' | '7-9' | '10-12';
export type GuideId = 'noor-lantern' | 'safa-sprout' | 'atlas-ink';
export type ReminderDay = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface ProgressSettings {
  language: UiLanguage;
  audioEnabled: boolean;
  transliterationEnabled: boolean;
  reduceSoundEffects: boolean;
  analyticsEnabled: boolean;
  readingSupportEnabled: boolean;
  reminderEnabled: boolean;
  reminderTime: string;
  reminderDays: ReminderDay[];
}

export interface ChildProfile {
  displayName: string;
  ageBand: AgeBand;
  dailyGoalMinutes: number;
  guideId: GuideId;
  placementLevel: 'seed' | 'sprout' | 'reader';
  createdAt: string;
}

export interface OnboardingState {
  parentComplete: boolean;
  childComplete: boolean;
  placementComplete: boolean;
  completedAt?: string;
}

export interface ReviewState {
  strength: number;
  lastPracticedDate: string;
  dueDate: string;
}

export interface SpeakingPracticeState {
  attempts: number;
  countedAttempts: number;
  lastPracticedDate: string;
  teacherReviewRecommended: boolean;
}

export interface SurahMemorizationState {
  sessions: number;
  listenedCount: number;
  repeatedCount: number;
  parentChecks: number;
  lastPracticedDate: string;
  teacherReviewRequired: boolean;
}

export interface QuranReadinessState {
  sessions: number;
  listenedCount: number;
  repeatedCount: number;
  parentChecks: number;
  teacherReviewRequired: boolean;
  lastPracticedDate?: string;
}

export interface HarakahPracticeState {
  attempts: number;
  lastPracticedDate: string;
}

export interface ChildProgress {
  profile?: ChildProfile;
  onboarding: OnboardingState;
  lettersLearned: string[];
  lettersPracticed: string[];
  letterReview: Record<string, ReviewState>;
  surahReview: Record<number, ReviewState>;
  speakingPractice: Record<string, SpeakingPracticeState>;
  surahMemorization: Record<number, SurahMemorizationState>;
  quranReadiness: QuranReadinessState;
  harakahPractice: Record<string, HarakahPracticeState>;
  dailySessionsCompleted: Record<string, number>;
  gamesCompleted: Record<string, number>;
  starsEarned: number;
  flowersEarned: number;
  lanternBadges: string[];
  surahsPracticed: Record<number, number>;
  harakatUnlocked: string[];
  gentleStreakDays: number;
  lastPracticeDate?: string;
  settings: ProgressSettings;
}

export interface ProgressSummary {
  learnedLetterCount: number;
  practicedLetterCount: number;
  gamesCompletedCount: number;
  starsEarned: number;
  surahsPracticedCount: number;
  harakatUnlockedCount: number;
  harakahPracticeCount: number;
  memorizationSessionCount: number;
  quranReadinessSessionCount: number;
  parentCheckCount: number;
  dailySessionCount: number;
  gentleStreakDays: number;
}
