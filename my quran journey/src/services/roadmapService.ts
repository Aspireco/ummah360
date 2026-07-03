import type { ChildProgress } from '@/types/progress';

export interface RoadmapMilestone {
  id: string;
  label: string;
  focus: string;
  parentRole: string;
}

export interface CurriculumRoadmap {
  thirtyDay: RoadmapMilestone[];
  ninetyDay: RoadmapMilestone[];
  yearly: RoadmapMilestone[];
}

export const createCurriculumRoadmap = (progress: ChildProgress): CurriculumRoadmap => {
  const ageBand = progress.profile?.ageBand ?? '7-9';
  const dailyGoal = progress.profile?.dailyGoalMinutes ?? 7;

  return {
    thirtyDay: [
      {
        id: 'week-1',
        label: 'Week 1',
        focus: `Arabic sounds, listening posture, and ${dailyGoal}-minute routine`,
        parentRole: 'Sit nearby for the first two sessions and praise careful listening.',
      },
      {
        id: 'week-2',
        label: 'Week 2',
        focus: 'Letter forms, tracing confidence, and fatha/kasra/damma awareness',
        parentRole: 'Check tracing posture and replay letter audio slowly.',
      },
      {
        id: 'week-3',
        label: 'Week 3',
        focus: 'Short word blending and right-to-left eye movement',
        parentRole: 'Ask the child to point from right to left before reading.',
      },
      {
        id: 'week-4',
        label: 'Week 4',
        focus: 'Quran readiness: adab, repeat-after-me, and calm revision',
        parentRole: 'Confirm Quran practice stays supervised and respectful.',
      },
    ],
    ninetyDay: [
      {
        id: 'month-1',
        label: 'Month 1',
        focus: 'All beginner letter sounds, large-form tracing, and gentle daily habit',
        parentRole: 'Review the dashboard once a week and keep practice short.',
      },
      {
        id: 'month-2',
        label: 'Month 2',
        focus: 'Letter positions, core harakat, and first Quran-ready words',
        parentRole: 'Listen for rushed sounds and mark hard letters for review.',
      },
      {
        id: 'month-3',
        label: 'Month 3',
        focus: `Age ${ageBand} reading fluency, memorization readiness, and spaced revision`,
        parentRole: 'Schedule a teacher check before adding verified surah content.',
      },
    ],
    yearly: [
      {
        id: 'quarter-1',
        label: 'Quarter 1',
        focus: 'Arabic decoding foundation and child-safe learning rhythm',
        parentRole: 'Keep the routine consistent without pressure streaks.',
      },
      {
        id: 'quarter-2',
        label: 'Quarter 2',
        focus: 'Quran reading readiness, makharij basics, and supervised memorization',
        parentRole: 'Use teacher review before treating recitation as mastered.',
      },
      {
        id: 'quarter-3',
        label: 'Quarter 3',
        focus: 'Short surah revision, vocabulary links, and teacher review checkpoints',
        parentRole: 'Print or share reports with a Quran teacher.',
      },
      {
        id: 'quarter-4',
        label: 'Quarter 4',
        focus: 'Confident Arabic beginner reading and respectful Quran practice independence',
        parentRole: 'Celebrate growth with a certificate and plan the next level.',
      },
    ],
  };
};
