import { createDailyPlan, type DailyPlanItem, type DailyPlanKind } from '@/services/learningPlanService';
import type { ChildProgress } from '@/types/progress';

export type DailySessionStepStatus = 'complete' | 'current' | 'upcoming';

export type DailySessionDestination =
  | { routeName: 'LetterLesson'; params: { letterId: string } }
  | { routeName: 'QuranReadiness' }
  | { routeName: 'QuranWords' }
  | { routeName: 'Surahs' }
  | { routeName: 'Progress' };

export interface DailySessionStep {
  id: string;
  kind: DailyPlanKind;
  title: string;
  subtitle: string;
  actionLabel: string;
  status: DailySessionStepStatus;
  destination: DailySessionDestination;
  respectNote?: string;
}

export interface GuidedDailySession {
  greetingName: string;
  goalMinutes: number;
  steps: DailySessionStep[];
  completedCount: number;
  isComplete: boolean;
  nextStep?: DailySessionStep;
  completionTitle: string;
  completionMessage: string;
}

export interface DailySessionSummary {
  completedToday: boolean;
  completionsToday: number;
  title: string;
  caption: string;
  actionLabel: string;
}

const toDateKey = (date: Date): string => date.toISOString().slice(0, 10);

const toDestination = (item: DailyPlanItem): DailySessionDestination => {
  if ((item.kind === 'arabic' || item.kind === 'revision') && item.targetId) {
    return {
      routeName: 'LetterLesson',
      params: { letterId: item.targetId },
    };
  }

  if (item.kind === 'quran-readiness') {
    return { routeName: 'QuranReadiness' };
  }

  if (item.kind === 'word-reading') {
    return { routeName: 'QuranWords' };
  }

  return { routeName: 'Progress' };
};

const toActionLabel = (item: DailyPlanItem): string => {
  if (item.kind === 'arabic') {
    return 'Practice letter';
  }

  if (item.kind === 'quran-readiness') {
    return 'Practice readiness';
  }

  if (item.kind === 'word-reading') {
    return 'Read words';
  }

  return 'Review sound';
};

const toRespectNote = (item: DailyPlanItem): string | undefined => {
  if (item.kind !== 'quran-readiness') {
    return undefined;
  }

  return 'Quran ayah text stays hidden until verified sources, licensed recitation, and qualified review are complete.';
};

export const createDailySessionSummary = (
  progress: ChildProgress,
  today = new Date(),
): DailySessionSummary => {
  const completionsToday = progress.dailySessionsCompleted[toDateKey(today)] ?? 0;
  const completedToday = completionsToday > 0;

  return {
    completedToday,
    completionsToday,
    title: completedToday ? "Today's path complete" : "Today's path",
    caption: completedToday
      ? 'Beautiful effort logged. Extra practice is optional and never required for a streak.'
      : 'Short, adaptive practice for steady memory.',
    actionLabel: completedToday ? 'Practice again' : "Start today's path",
  };
};

export const createGuidedDailySession = (
  progress: ChildProgress,
  completedStepIds: string[],
  today = new Date(),
): GuidedDailySession => {
  const dailyPlan = createDailyPlan(progress, today);
  const completedSet = new Set(completedStepIds);
  const firstIncompleteIndex = dailyPlan.items.findIndex((item) => !completedSet.has(item.id));

  const steps = dailyPlan.items.map<DailySessionStep>((item, index) => {
    const isComplete = completedSet.has(item.id);
    const isCurrent = !isComplete && index === firstIncompleteIndex;

    return {
      id: item.id,
      kind: item.kind,
      title: item.title,
      subtitle: item.subtitle,
      actionLabel: toActionLabel(item),
      status: isComplete ? 'complete' : isCurrent ? 'current' : 'upcoming',
      destination: toDestination(item),
      respectNote: toRespectNote(item),
    };
  });
  const completedCount = steps.filter((step) => step.status === 'complete').length;
  const nextStep = steps.find((step) => step.status !== 'complete');

  return {
    greetingName: dailyPlan.greetingName,
    goalMinutes: dailyPlan.goalMinutes,
    steps,
    completedCount,
    isComplete: completedCount === steps.length,
    nextStep,
    completionTitle: 'Garden path complete',
    completionMessage: 'Beautiful effort. Come back tomorrow for another calm Arabic and Quran-readiness session.',
  };
};
