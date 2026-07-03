import type { AgeBand, ChildProgress, ProgressSettings } from '@/types/progress';

export type AnalyticsArea = 'arabic' | 'quran' | 'parent' | 'game';

export type AnalyticsEventName =
  | 'lesson_started'
  | 'lesson_completed'
  | 'speaking_practice_recorded'
  | 'revision_completed'
  | 'game_completed'
  | 'parent_dashboard_opened';

export type AnalyticsMetadataValue = string | number | boolean;

export interface AnalyticsEventInput {
  name: AnalyticsEventName;
  area: AnalyticsArea;
  targetId?: string;
  metadata?: Record<string, AnalyticsMetadataValue | undefined>;
}

export interface SafeAnalyticsEvent {
  name: AnalyticsEventName;
  area: AnalyticsArea;
  targetId?: string;
  timestamp: string;
  ageBand: AgeBand | 'unknown';
  placementLevel: 'seed' | 'sprout' | 'reader' | 'unknown';
  dailyGoalMinutes: number;
  metadata: Record<string, AnalyticsMetadataValue>;
}

export interface AnalyticsConsentSummary {
  enabled: boolean;
  label: string;
  description: string;
}

const unsafeMetadataKeys = new Set([
  'displayName',
  'childName',
  'learnerName',
  'quranText',
  'ayahText',
  'arabicText',
  'translation',
  'transliteration',
  'recordingUri',
  'recordingUrl',
  'audioTranscript',
  'email',
  'phone',
]);

const unsafeKeyFragments = ['name', 'qurantext', 'ayahtext', 'arabictext', 'translation', 'transliteration', 'recording', 'transcript'];

const isSafeMetadataKey = (key: string): boolean => {
  const normalized = key.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();

  return !unsafeMetadataKeys.has(key) && !unsafeKeyFragments.some((fragment) => normalized.includes(fragment));
};

const sanitizeTargetId = (targetId: string | undefined): string | undefined => {
  if (!targetId?.trim()) {
    return undefined;
  }

  return targetId.trim().slice(0, 64);
};

const sanitizeMetadata = (
  metadata: AnalyticsEventInput['metadata'] = {},
): Record<string, AnalyticsMetadataValue> =>
  Object.entries(metadata).reduce<Record<string, AnalyticsMetadataValue>>((safe, [key, value]) => {
    if (value === undefined || !isSafeMetadataKey(key)) {
      return safe;
    }

    if (typeof value === 'string') {
      safe[key] = value.trim().slice(0, 80);
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      safe[key] = value;
    }

    return safe;
  }, {});

export const createSafeAnalyticsEvent = (
  progress: ChildProgress,
  input: AnalyticsEventInput,
  now = new Date(),
): SafeAnalyticsEvent | null => {
  if (!progress.settings.analyticsEnabled) {
    return null;
  }

  return {
    name: input.name,
    area: input.area,
    targetId: sanitizeTargetId(input.targetId),
    timestamp: now.toISOString(),
    ageBand: progress.profile?.ageBand ?? 'unknown',
    placementLevel: progress.profile?.placementLevel ?? 'unknown',
    dailyGoalMinutes: progress.profile?.dailyGoalMinutes ?? 7,
    metadata: sanitizeMetadata(input.metadata),
  };
};

export const getAnalyticsConsentSummary = (settings: ProgressSettings): AnalyticsConsentSummary => ({
  enabled: settings.analyticsEnabled,
  label: 'Privacy-safe analytics',
  description: settings.analyticsEnabled
    ? 'Parents have allowed aggregate learning events. Child names, Quran text, recordings, and contact details are never collected.'
    : 'Analytics is off. Parents can opt in to aggregate learning events without child names, Quran text, or recordings.',
});
