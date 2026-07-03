import type { ChildProgress, ReminderDay } from '@/types/progress';

export interface ReminderPolicy {
  enabled: boolean;
  localTime: string;
  days: ReminderDay[];
  title: string;
  description: string;
}

const dayLabels: Record<ReminderDay, string> = {
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun',
};

const utcDayToReminderDay: ReminderDay[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

const validDays = new Set<ReminderDay>(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']);

const normalizeDays = (days: ReminderDay[]): ReminderDay[] => {
  const uniqueDays = days.filter((day, index) => validDays.has(day) && days.indexOf(day) === index);
  return uniqueDays.length > 0 ? uniqueDays : ['mon', 'tue', 'wed', 'thu', 'fri'];
};

const normalizeTime = (time: string): string => {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);

  if (!match) {
    return '18:00';
  }

  return `${match[1]}:${match[2]}`;
};

const toDateKey = (date: Date): string => date.toISOString().slice(0, 10);

const toMinutes = (time: string): number => {
  const [hours, minutes] = time.split(':').map((part) => Number.parseInt(part, 10));
  return hours * 60 + minutes;
};

const currentUtcMinutes = (date: Date): number => date.getUTCHours() * 60 + date.getUTCMinutes();

export const createReminderPolicy = (progress: ChildProgress): ReminderPolicy => {
  const days = normalizeDays(progress.settings.reminderDays);
  const localTime = normalizeTime(progress.settings.reminderTime);
  const enabled = progress.settings.reminderEnabled && days.length > 0;
  const dayList = days.map((day) => dayLabels[day]).join(', ');

  return {
    enabled,
    localTime,
    days,
    title: enabled ? 'Gentle practice reminder' : 'Reminders off',
    description: enabled
      ? `A quiet parent-controlled reminder can appear after ${localTime} on ${dayList}. No streak loss, no shame, and no child-facing pressure.`
      : 'Practice reminders are off. Parents can turn on a gentle prompt without streak loss or pressure.',
  };
};

export const shouldShowPracticeReminder = (
  progress: ChildProgress,
  now = new Date(),
): boolean => {
  const policy = createReminderPolicy(progress);

  if (!policy.enabled || progress.lastPracticeDate === toDateKey(now)) {
    return false;
  }

  const today = utcDayToReminderDay[now.getUTCDay()];

  return policy.days.includes(today) && currentUtcMinutes(now) >= toMinutes(policy.localTime);
};
