import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  applyPlacementResult,
  completeChildOnboarding as completeChildOnboardingProgress,
  completeParentOnboarding as completeParentOnboardingProgress,
  createDefaultProgress,
  loadProgress,
  markLetterLearned,
  markLetterPracticed,
  markSurahPracticed,
  recordHarakahPractice,
  recordDailySessionCompleted,
  recordMemorizationPractice,
  recordQuranReadinessPractice,
  recordSpeakingPractice,
  recordGameCompleted,
  resetProgress,
  saveProgress,
  updateSettings,
  updateChildProfile,
} from '@/services/progressService';
import type { PlacementResult } from '@/services/learningPlanService';
import type { SpeakingFeedback, SpeakingTargetType } from '@/services/speakingPracticeService';
import type { GameId } from '@/types/game';
import type { ChildProfile, ChildProgress, GuideId, ProgressSettings } from '@/types/progress';

interface ProgressContextValue {
  progress: ChildProgress;
  loading: boolean;
  completeLetter: (letterId: string) => Promise<void>;
  practiceLetter: (letterId: string) => Promise<void>;
  practiceHarakah: (harakahId: string) => Promise<void>;
  completeGame: (gameId: GameId) => Promise<void>;
  practiceSurah: (surahNumber: number) => Promise<void>;
  recordMemorization: (practice: {
    surahNumber: number;
    listenedCount: number;
    repeatedCount: number;
    parentChecked: boolean;
  }) => Promise<void>;
  recordQuranReadiness: (practice: {
    adabReady: boolean;
    listened: boolean;
    repeated: boolean;
    parentChecked: boolean;
  }) => Promise<void>;
  completeDailySession: () => Promise<void>;
  recordSpeaking: (attempt: {
    targetType: SpeakingTargetType;
    targetId: string;
    feedback: SpeakingFeedback;
  }) => Promise<void>;
  setProfile: (profile: Partial<Pick<ChildProfile, 'displayName' | 'ageBand' | 'dailyGoalMinutes'>>) => Promise<void>;
  completeParentOnboarding: () => Promise<void>;
  completeChildOnboarding: (guideId: GuideId) => Promise<void>;
  completePlacement: (result: PlacementResult) => Promise<void>;
  setSettings: (settings: Partial<ProgressSettings>) => Promise<void>;
  reset: () => Promise<void>;
}

const ProgressContext = createContext<ProgressContextValue | undefined>(undefined);

export const ProgressProvider = ({ children }: { children: ReactNode }) => {
  const [progress, setProgress] = useState<ChildProgress>(createDefaultProgress());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    loadProgress()
      .then((loaded) => {
        if (mounted) {
          setProgress(loaded);
        }
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  const persist = useCallback(async (nextProgress: ChildProgress) => {
    setProgress(nextProgress);
    await saveProgress(nextProgress);
  }, []);

  const value = useMemo<ProgressContextValue>(
    () => ({
      progress,
      loading,
      completeLetter: async (letterId) => persist(markLetterLearned(progress, letterId)),
      practiceLetter: async (letterId) => persist(markLetterPracticed(progress, letterId)),
      practiceHarakah: async (harakahId) => persist(recordHarakahPractice(progress, harakahId)),
      completeGame: async (gameId) => persist(recordGameCompleted(progress, gameId)),
      practiceSurah: async (surahNumber) => persist(markSurahPracticed(progress, surahNumber)),
      recordMemorization: async (practice) => persist(recordMemorizationPractice(progress, practice)),
      recordQuranReadiness: async (practice) => persist(recordQuranReadinessPractice(progress, practice)),
      completeDailySession: async () => persist(recordDailySessionCompleted(progress)),
      recordSpeaking: async (attempt) => persist(recordSpeakingPractice(progress, attempt)),
      setProfile: async (profile) => persist(updateChildProfile(progress, profile)),
      completeParentOnboarding: async () => persist(completeParentOnboardingProgress(progress)),
      completeChildOnboarding: async (guideId) => persist(completeChildOnboardingProgress(progress, guideId)),
      completePlacement: async (result) => persist(applyPlacementResult(progress, result)),
      setSettings: async (settings) => persist(updateSettings(progress, settings)),
      reset: async () => {
        const fresh = await resetProgress();
        setProgress(fresh);
      },
    }),
    [loading, persist, progress],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
};

export const useProgress = (): ProgressContextValue => {
  const context = useContext(ProgressContext);

  if (!context) {
    throw new Error('useProgress must be used inside ProgressProvider');
  }

  return context;
};
