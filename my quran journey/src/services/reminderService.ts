import type { ChildProgress, ReminderDay } from '@/types/progress';

export interface ReminderPolicy {
  enabled: boolean;
  localTime: string;
  days: ReminderDay[];
  title: string;
  description: string;
}

export interface ReminderDayOption {
  day: ReminderDay;
  label: string;
  selected: boolean;
}

export interface ReminderTimeOption {
  localTime: string;
  label: string;
  selected: boolean;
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

const reminderDayOrder: ReminderDay[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const reminderTimePresets = ['16:30', '17:00', '17:30', '18:00', '18:30', '19:00'];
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

const formatReminderTimeLabel = (localTime: string): string => {
  const [hours = 18, minutes = 0] = localTime.split(':').map((part) => Number.parseInt(part, 10));
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours % 12 || 12;
  return `${displayHour}:${minutes.toString().padStart(2, '0')} ${suffix}`;
};

export const getReminderDayOptions = (progress: ChildProgress): ReminderDayOption[] => {
  const selectedDays = new Set(normalizeDays(progress.settings.reminderDays));

  return reminderDayOrder.map((day) => ({
    day,
    label: dayLabels[day],
    selected: selectedDays.has(day),
  }));
};

export const getReminderTimeOptions = (progress: ChildProgress): ReminderTimeOption[] => {
  const selectedTime = normalizeTime(progress.settings.reminderTime);
  const times = reminderTimePresets.includes(selectedTime)
    ? reminderTimePresets
    : [...reminderTimePresets, selectedTime].sort();

  return times.map((localTime) => ({
    localTime,
    label: formatReminderTimeLabel(localTime),
    selected: localTime === selectedTime,
  }));
};

export const toggleReminderDay = (days: ReminderDay[], day: ReminderDay): ReminderDay[] => {
  const normalizedDays = normalizeDays(days);

  if (normalizedDays.includes(day)) {
    return normalizedDays.length === 1
      ? normalizedDays
      : reminderDayOrder.filter((item) => item !== day && normalizedDays.includes(item));
  }

  return reminderDayOrder.filter((item) => item === day || normalizedDays.includes(item));
};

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
