import { createRevisionQueue, createSurahRevisionQueue } from '@/services/revisionService';
import type { ChildProgress } from '@/types/progress';

export type LearningInsightArea = 'arabic' | 'quran' | 'speaking' | 'habit';
export type LearningInsightSeverity = 'urgent' | 'attention' | 'info';

export interface LearningInsight {
  id: string;
  area: LearningInsightArea;
  severity: LearningInsightSeverity;
  title: string;
  detail: string;
  action: string;
}

const severityRank: Record<LearningInsightSeverity, number> = {
  urgent: 0,
  attention: 1,
  info: 2,
};

const sortInsights = (insights: LearningInsight[]): LearningInsight[] =>
  [...insights].sort((left, right) => severityRank[left.severity] - severityRank[right.severity]);

export const createLearningInsights = (
  progress: ChildProgress,
  today = new Date(),
): LearningInsight[] => {
  const insights: LearningInsight[] = [];
  const arabicReviewQueue = createRevisionQueue(progress, today);
  const quranRevisionQueue = createSurahRevisionQueue(progress, today);
  const needsTeacherReview = Object.values(progress.speakingPractice).some(
    (practice) => practice.teacherReviewRecommended,
  );

  if (needsTeacherReview) {
    insights.push({
      id: 'teacher-recitation-review',
      area: 'speaking',
      severity: 'urgent',
      title: 'Teacher review recommended',
      detail: 'A Quran speaking practice was marked for human review. The app should not certify recitation accuracy.',
      action: 'Ask a qualified teacher to listen before counting this as Quran mastery.',
    });
  }

  if (arabicReviewQueue.length > 0) {
    insights.push({
      id: 'arabic-review-due',
      area: 'arabic',
      severity: 'attention',
      title: 'Arabic review is due',
      detail: `${arabicReviewQueue.length} Arabic sound or letter item${arabicReviewQueue.length === 1 ? '' : 's'} should be reviewed today.`,
      action: `Start with ${arabicReviewQueue[0]?.title ?? 'the first due letter'} in a short session.`,
    });
  }

  if (quranRevisionQueue.length > 0) {
    insights.push({
      id: 'quran-revision-due',
      area: 'quran',
      severity: 'attention',
      title: 'Quran revision is due',
      detail: `${quranRevisionQueue.length} parent-supervised surah revision item${quranRevisionQueue.length === 1 ? '' : 's'} should be reviewed today.`,
      action: 'Use listen-and-repeat gently, then have a parent or teacher confirm readiness.',
    });
  }

  if (progress.quranReadiness.sessions > 0 && progress.quranReadiness.teacherReviewRequired) {
    insights.push({
      id: 'quran-readiness-teacher-review',
      area: 'quran',
      severity: 'attention',
      title: 'Quran readiness needs review',
      detail: `${progress.quranReadiness.sessions} readiness session${progress.quranReadiness.sessions === 1 ? '' : 's'} logged. This is practice, not recitation certification.`,
      action: 'Ask a qualified teacher to confirm pronunciation before counting Quran recitation mastery.',
    });
  }

  if (insights.length === 0) {
    insights.push({
      id: 'steady-progress',
      area: 'habit',
      severity: 'info',
      title: 'Steady progress',
      detail: 'No urgent review is due right now.',
      action: 'Keep the next session short, warm, and consistent.',
    });
  }

  return sortInsights(insights);
};

export const getPriorityInsight = (
  progress: ChildProgress,
  today = new Date(),
): LearningInsight | undefined => createLearningInsights(progress, today)[0];
