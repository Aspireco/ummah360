/// <reference types="node" />

import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { arabicLetters, getLetterById, harakat } from '@/data/arabicLetters';
import { practiceWords } from '@/data/practiceWords';
import { placeholderSurahs } from '@/data/surahs.placeholder';
import {
  canDisplayAyahAsFinal,
  canPublishQuranContent,
  isVerified,
} from '@/services/contentVerificationService';
import { createQuranReleaseChecklist } from '@/services/quranReleaseService';
import { getEarnedMilestoneBadges, getMilestoneBadgeStatuses } from '@/services/rewardService';
import { createCurriculumRoadmap } from '@/services/roadmapService';
import { createParentProgressReport, createPrintableParentReport, getCertificateEligibility } from '@/services/reportService';
import {
  createSpeakingPrompt,
  evaluateSpeakingAttempt,
} from '@/services/speakingPracticeService';
import {
  createMemorizationSession,
  evaluateMemorizationPracticeAttempt,
} from '@/services/memorizationService';
import {
  createQuranReadinessSession,
  evaluateQuranReadinessPracticeAttempt,
} from '@/services/quranReadinessService';
import {
  createPracticeWordPlan,
} from '@/services/practiceWordService';
import {
  checkLetterFormAnswer,
  createLetterFormChallenge,
} from '@/services/letterFormService';
import {
  createHarakatLessonPlan,
} from '@/services/harakatLessonService';
import {
  createReviewManifestFromBundle,
  formatQuranImportValidationReport,
  getQuranImportRequirements,
  validateQuranContentBundle,
  type QuranContentBundle,
} from '@/services/quranImportService';
import {
  createSafeAnalyticsEvent,
  getAnalyticsConsentSummary,
} from '@/services/analyticsService';
import {
  createLearningInsights,
  getPriorityInsight,
} from '@/services/learningInsightService';
import {
  createDailySessionSummary,
  createGuidedDailySession,
} from '@/services/dailySessionService';
import {
  createDefaultProgress,
  applyPlacementResult,
  completeChildOnboarding,
  completeParentOnboarding,
  getDailyGoalOptions,
  loadProgress,
  markLetterLearned,
  markLetterPracticed,
  markSurahPracticed,
  recordDailySessionCompleted,
  recordHarakahPractice,
  recordMemorizationPractice,
  recordQuranReadinessPractice,
  recordSpeakingPractice,
  recordGameCompleted,
  saveProgress,
  summarizeProgress,
  updateSettings,
  updateChildProfile,
  type StorageAdapter,
} from '@/services/progressService';
import {
  createDailyPlan,
  scorePlacement,
} from '@/services/learningPlanService';
import {
  getLetterMasteryStatus,
} from '@/services/masteryService';
import {
  createRevisionQueue,
  createSurahRevisionQueue,
  scheduleNextReview,
} from '@/services/revisionService';
import {
  createReminderPolicy,
  getReminderDayOptions,
  getReminderTimeOptions,
  shouldShowPracticeReminder,
  toggleReminderDay,
} from '@/services/reminderService';
import { getCurriculumPlan } from '@/services/curriculumService';
import {
  createParentGateChallenge,
  validateParentGateAnswer,
} from '@/services/parentGateService';
import { checkHarakahAnswer, checkLetterAnswer, checkTextAnswer } from '@/utils/gameLogic';
import {
  createReadableTextProps,
  canPlayFeedbackAudio,
  getReadingSupportDefaults,
  getTextScalingDefaults,
  shouldUseSensoryFeedback,
} from '@/utils/accessibility';
import { evaluateTrace } from '@/utils/traceValidation';
import { hasAllArabicLetters, hasRequiredLetterForms } from '@/utils/validation';

const arabicScriptPattern = /[\u0600-\u06FF]/;
const mojibakePattern = /[ØÙÃÂ]/;

const assert = (condition: boolean, message: string) => {
  if (!condition) {
    throw new Error(message);
  }
};

const createMemoryStorage = (): StorageAdapter => {
  const data = new Map<string, string>();

  return {
    async getItem(key) {
      return data.get(key) ?? null;
    },
    async setItem(key, value) {
      data.set(key, value);
    },
    async removeItem(key) {
      data.delete(key);
    },
  };
};

const testArabicLetters = () => {
  assert(hasAllArabicLetters(), 'Arabic letters array should contain exactly 28 letters.');
  assert(hasRequiredLetterForms(), 'Every Arabic letter should define isolated, beginning, middle, and end forms.');
  assert(arabicLetters.every((letter) => letter.audioKey.startsWith('letters/')), 'Every letter needs a placeholder audio key.');
  assert(
    arabicLetters.every((letter) => [
      letter.arabic,
      letter.nameArabic,
      letter.isolatedForm,
      letter.beginningForm,
      letter.middleForm,
      letter.endForm,
      letter.exampleWordArabic,
    ].every((value) => arabicScriptPattern.test(value))),
    'Every Arabic letter label, form, and example should use readable Arabic Unicode.',
  );
  assert(
    arabicLetters.every((letter) => [
      letter.arabic,
      letter.nameArabic,
      letter.isolatedForm,
      letter.beginningForm,
      letter.middleForm,
      letter.endForm,
      letter.exampleWordArabic,
    ].every((value) => !mojibakePattern.test(value))),
    'Arabic letter labels should not contain mojibake markers.',
  );
  assert(
    harakat.every((harakah) =>
      arabicScriptPattern.test(harakah.arabicName) &&
      arabicScriptPattern.test(harakah.mark) &&
      !mojibakePattern.test(harakah.arabicName) &&
      !mojibakePattern.test(harakah.mark),
    ),
    'Every harakah name and mark should use readable Arabic Unicode.',
  );
  assert(
    practiceWords.every((word) => arabicScriptPattern.test(word.arabic) && !mojibakePattern.test(word.arabic)),
    'Every practice word should use readable Arabic Unicode.',
  );
};

const testProgressService = async () => {
  const storage = createMemoryStorage();
  const initial = createDefaultProgress();
  const profiled = updateChildProfile(initial, {
    displayName: 'Amina',
    ageBand: '7-9',
    dailyGoalMinutes: 8,
  });
  const renamedProfile = updateChildProfile(profiled, { displayName: ' Maryam ' });
  const onboarded = completeChildOnboarding(completeParentOnboarding(profiled), 'noor-lantern');
  const updated = recordGameCompleted(markLetterLearned(onboarded, 'alif'), 'letter-pop');
  const defaultGoalOptions = getDailyGoalOptions(initial);
  const profiledGoalOptions = getDailyGoalOptions(profiled);

  assert(renamedProfile.profile?.displayName === 'Maryam', 'Partial child profile updates should trim the new child name.');
  assert(renamedProfile.profile?.ageBand === '7-9', 'Partial child profile updates should preserve the existing age band.');
  assert(renamedProfile.profile?.dailyGoalMinutes === 8, 'Partial child profile updates should preserve the existing daily goal.');
  assert(renamedProfile.profile?.guideId === 'noor-lantern', 'Partial child profile updates should preserve the existing guide.');
  assert(renamedProfile.profile?.placementLevel === 'seed', 'Partial child profile updates should preserve placement level.');
  await saveProgress(updated, storage);
  const loaded = await loadProgress(storage);

  assert(loaded.profile?.displayName === 'Amina', 'Saved progress should preserve child profile name.');
  assert(loaded.profile?.guideId === 'noor-lantern', 'Saved progress should preserve child guide choice.');
  assert(loaded.onboarding.parentComplete, 'Saved progress should preserve parent onboarding state.');
  assert(loaded.onboarding.childComplete, 'Saved progress should preserve child onboarding state.');
  assert(loaded.lettersLearned.includes('alif'), 'Saved progress should include learned letter.');
  assert(loaded.gamesCompleted['letter-pop'] === 1, 'Saved progress should include completed game count.');
  assert(loaded.starsEarned >= 2, 'Progress should award stars for lessons and games.');
  assert(defaultGoalOptions.map((option) => option.minutes).join(',') === '5,7,10,15', 'Daily goal options should expose healthy short-session presets.');
  assert(defaultGoalOptions.find((option) => option.minutes === 7)?.selected === true, 'Daily goal options should default to seven minutes.');
  assert(profiledGoalOptions.map((option) => option.minutes).join(',') === '5,7,8,10,15', 'Daily goal options should include the current custom goal.');
  assert(profiledGoalOptions.find((option) => option.minutes === 8)?.selected === true, 'Daily goal options should mark the current profile goal.');
  assert(profiledGoalOptions.every((option) => option.label.endsWith(' min')), 'Daily goal options should use compact parent-facing labels.');
};

const testLearningPlanService = () => {
  const progress = markLetterLearned(createDefaultProgress(), 'alif', new Date('2026-01-01T08:00:00Z'));
  const plan = createDailyPlan(progress, new Date('2026-01-01T08:00:00Z'));
  const duePlan = createDailyPlan(progress, new Date('2026-01-02T08:00:00Z'));
  const mastery = getLetterMasteryStatus(progress, 'alif', new Date('2026-01-02T08:00:00Z'));

  assert(plan.goalMinutes === 7, 'Default daily plan should use a seven-minute goal.');
  assert(plan.items.length === 3, 'Daily plan should include Arabic, Quran readiness, and revision items.');
  assert(plan.items[0].kind === 'arabic', 'First daily plan item should focus on Arabic.');
  assert(plan.items[0].targetId === 'ba', 'Daily plan should choose the first unlearned Arabic letter.');
  assert(plan.items.some((item) => item.kind === 'quran-readiness'), 'Daily plan should include Quran readiness.');
  assert(duePlan.items[0].kind === 'revision', 'Daily plan should prioritize due review before new material.');
  assert(duePlan.items[0].targetId === 'alif', 'Due review should target the due practiced letter.');
  assert(mastery.status === 'review_due', 'Mastery status should identify due letter review.');
  assert(mastery.strength === 1, 'Mastery status should expose review strength.');

  const placement = scorePlacement([
    { skillId: 'letter-alif', correct: true },
    { skillId: 'letter-ba', correct: true },
    { skillId: 'harakah-fatha', correct: true },
    { skillId: 'blend-bab', correct: false },
  ]);
  const perfectShortPlacement = scorePlacement([
    { skillId: 'letter-alif', correct: true },
    { skillId: 'letter-ba', correct: true },
    { skillId: 'harakah-fatha', correct: true },
    { skillId: 'blend-bab', correct: true },
  ]);

  assert(placement.correctCount === 3, 'Placement should count correct answers.');
  assert(placement.level === 'sprout', 'Three correct placement answers should place child at sprout level.');
  assert(placement.recommendedStart === 'letter-forms', 'Sprout placement should start at letter forms.');
  assert(perfectShortPlacement.level === 'reader', 'Perfect short placement should be able to place a child at reader level.');
  assert(perfectShortPlacement.recommendedStart === 'word-reading', 'Reader placement should start at word reading.');

  const placedProgress = applyPlacementResult(createDefaultProgress(), placement);
  const readerProgress = applyPlacementResult(createDefaultProgress(), perfectShortPlacement);
  const sproutPlan = createDailyPlan(placedProgress, new Date('2026-01-01T08:00:00Z'));
  const readerPlan = createDailyPlan(readerProgress, new Date('2026-01-01T08:00:00Z'));
  assert(placedProgress.profile?.placementLevel === 'sprout', 'Placement result should update profile placement level.');
  assert(placedProgress.onboarding.placementComplete, 'Placement result should mark placement onboarding complete.');
  assert(placedProgress.lettersLearned.includes('alif'), 'Placement should preserve correctly identified Alif as learned.');
  assert(placedProgress.lettersLearned.includes('ba'), 'Placement should preserve correctly identified Ba as learned.');
  assert(placedProgress.letterReview.alif?.strength === 1, 'Placement-mastered Alif should enter spaced review.');
  assert(placedProgress.letterReview.ba?.strength === 1, 'Placement-mastered Ba should enter spaced review.');
  assert(sproutPlan.items[0]?.targetId === 'ta', 'Sprout placement should continue after demonstrated letters.');
  assert(readerPlan.items[0]?.kind === 'word-reading', 'Reader placement should start the daily plan with word reading.');
  assert(readerPlan.items[0]?.targetId === 'practice-bab', 'Reader placement should start from the first readable practice word.');
};

const testDailySessionService = () => {
  const progress = markLetterLearned(createDefaultProgress(), 'alif', new Date('2026-01-01T08:00:00Z'));
  const session = createGuidedDailySession(progress, [], new Date('2026-01-01T08:00:00Z'));
  assert(session.steps.length === 3, 'Guided daily session should use the three-part daily path.');

  const firstStep = session.steps[0];
  const quranStep = session.steps[1];
  if (!firstStep || !quranStep) {
    throw new Error('Guided daily session should include Arabic and Quran readiness steps.');
  }

  const progressedSession = createGuidedDailySession(progress, [firstStep.id], new Date('2026-01-01T08:00:00Z'));
  const completedSession = createGuidedDailySession(progress, session.steps.map((step) => step.id), new Date('2026-01-01T08:00:00Z'));
  const recorded = recordDailySessionCompleted(progress, new Date('2026-01-06T08:00:00Z'));
  const openSummary = createDailySessionSummary(progress, new Date('2026-01-06T08:00:00Z'));
  const completeSummary = createDailySessionSummary(recorded, new Date('2026-01-06T20:00:00Z'));

  assert(firstStep.status === 'current', 'First session step should start as current.');
  assert(firstStep.destination.routeName === 'LetterLesson', 'Arabic session step should route to letter lesson.');
  assert(quranStep.kind === 'quran-readiness', 'Second session step should be Quran readiness.');
  assert(quranStep.destination.routeName === 'QuranReadiness', 'Quran readiness should route to dedicated adab practice.');
  assert(
    quranStep.respectNote?.includes('verified') ?? false,
    'Quran readiness step should explain verified content safeguards.',
  );
  assert(progressedSession.steps[0]?.status === 'complete', 'Completed session steps should be marked complete.');
  assert(progressedSession.steps[1]?.status === 'current', 'Next incomplete session step should become current.');
  assert(completedSession.isComplete, 'Session should be complete when all step ids are marked complete.');
  assert(recorded.dailySessionsCompleted['2026-01-06'] === 1, 'Daily session completion should be persisted by date.');
  assert(recorded.flowersEarned === progress.flowersEarned + 2, 'Daily session completion should award a calm completion reward.');
  assert(!openSummary.completedToday, 'Daily session summary should start incomplete before today is recorded.');
  assert(openSummary.actionLabel === "Start today's path", 'Daily session summary should invite the child to begin when not complete.');
  assert(completeSummary.completedToday, 'Daily session summary should detect a completed path on the same day.');
  assert(completeSummary.title === "Today's path complete", 'Daily session summary should change the home title after completion.');
  assert(completeSummary.actionLabel === 'Practice again', 'Daily session summary should frame extra practice as optional after completion.');
  assert(completeSummary.caption.includes('optional'), 'Daily session summary should avoid pressure after completion.');
};

const testRevisionService = () => {
  const firstReview = scheduleNextReview(undefined, new Date('2026-01-01T08:00:00Z'), true);
  const strongerReview = scheduleNextReview(firstReview, new Date('2026-01-02T08:00:00Z'), true);
  const resetReview = scheduleNextReview(strongerReview, new Date('2026-01-03T08:00:00Z'), false);
  const progress = markLetterPracticed(createDefaultProgress(), 'ba', new Date('2026-01-01T08:00:00Z'));
  const surahProgress = markSurahPracticed(createDefaultProgress(), 112, new Date('2026-01-01T08:00:00Z'));
  const dueQueue = createRevisionQueue(progress, new Date('2026-01-02T08:00:00Z'));
  const surahQueue = createSurahRevisionQueue(surahProgress, new Date('2026-01-02T08:00:00Z'));

  assert(firstReview.strength === 1, 'First correct review should start at strength one.');
  assert(firstReview.dueDate === '2026-01-02', 'First correct review should be due the next day.');
  assert(strongerReview.strength === 2, 'Second correct review should increase review strength.');
  assert(strongerReview.dueDate === '2026-01-05', 'Second correct review should space to three days.');
  assert(resetReview.strength === 1, 'Incorrect review should reset strength to one.');
  assert(dueQueue[0]?.targetId === 'ba', 'Revision queue should include due practiced letters.');
  assert(surahProgress.surahReview[112]?.dueDate === '2026-01-02', 'Surah practice should schedule Quran revision.');
  assert(surahQueue[0]?.surahNumber === 112, 'Surah revision queue should include due practiced surahs.');
};

const testMemorizationService = () => {
  const surah = placeholderSurahs.find((item) => item.surahNumber === 112);
  if (!surah) {
    throw new Error('Expected placeholder Surah 112 fixture.');
  }

  const session = createMemorizationSession(surah, createDefaultProgress());
  const invalidAttempt = evaluateMemorizationPracticeAttempt({
    listenedCount: 0,
    repeatedCount: 0,
    parentChecked: false,
  });
  const readyAttempt = evaluateMemorizationPracticeAttempt({
    listenedCount: 1,
    repeatedCount: 1,
    parentChecked: true,
  });
  const rejected = recordMemorizationPractice(createDefaultProgress(), {
    surahNumber: 112,
    listenedCount: 0,
    repeatedCount: 0,
    parentChecked: false,
  }, new Date('2026-01-07T08:00:00Z'));
  const recorded = recordMemorizationPractice(createDefaultProgress(), {
    surahNumber: 112,
    listenedCount: 2,
    repeatedCount: 2,
    parentChecked: true,
  }, new Date('2026-01-07T08:00:00Z'));

  assert(!session.canDisplayQuranText, 'Memorization session should not display unverified Quran text.');
  assert(session.safetyNote.includes('verified'), 'Memorization session should explain verified content safeguards.');
  assert(session.steps.length === 3, 'Memorization session should guide listen, repeat, and parent check.');
  assert(session.steps[0]?.id === 'listen', 'First memorization step should be listening.');
  assert(session.steps[2]?.id === 'parent-check', 'Final memorization step should be parent check.');
  assert(session.masteryRequiresTeacher, 'Quran memorization mastery should require qualified teacher review.');
  assert(!invalidAttempt.canSave, 'Memorization practice should not save before listening, repeating, and parent check.');
  assert(invalidAttempt.message.includes('Listen'), 'Invalid memorization practice should explain the next required action.');
  assert(readyAttempt.canSave, 'Memorization practice should save after listen-repeat-parent check.');
  assert(Object.keys(rejected.surahMemorization).length === 0, 'Invalid memorization practice should not create session progress.');
  assert(rejected.flowersEarned === 0, 'Invalid memorization practice should not award flowers.');
  assert(recorded.surahMemorization[112]?.sessions === 1, 'Memorization practice should persist session count.');
  assert(recorded.surahMemorization[112]?.listenedCount === 2, 'Memorization practice should persist listening count.');
  assert(recorded.surahMemorization[112]?.repeatedCount === 2, 'Memorization practice should persist repeat count.');
  assert(recorded.surahMemorization[112]?.parentChecks === 1, 'Memorization practice should persist parent checks.');
  assert(recorded.surahMemorization[112]?.teacherReviewRequired, 'Memorization practice should keep teacher review required.');
  assert(recorded.surahReview[112]?.dueDate === '2026-01-08', 'Memorization practice should schedule Quran revision.');
};

const testQuranReadinessService = () => {
  const session = createQuranReadinessSession(createDefaultProgress());
  const invalidAttempt = evaluateQuranReadinessPracticeAttempt({
    adabReady: false,
    listened: false,
    repeated: false,
    parentChecked: false,
  });
  const readyAttempt = evaluateQuranReadinessPracticeAttempt({
    adabReady: true,
    listened: true,
    repeated: true,
    parentChecked: true,
  });
  const rejected = recordQuranReadinessPractice(createDefaultProgress(), {
    adabReady: false,
    listened: true,
    repeated: true,
    parentChecked: true,
  }, new Date('2026-01-09T08:00:00Z'));
  const recorded = recordQuranReadinessPractice(createDefaultProgress(), {
    adabReady: true,
    listened: true,
    repeated: true,
    parentChecked: true,
  }, new Date('2026-01-09T08:00:00Z'));

  assert(session.sacredTextHidden, 'Quran readiness should hide sacred text until release verification is complete.');
  assert(session.teacherReviewRequired, 'Quran readiness should require qualified teacher review.');
  assert(session.rewardTone === 'respectful', 'Quran readiness rewards should stay respectful.');
  assert(
    session.steps.map((step) => step.id).join(',') === 'adab,listen,repeat,parent-check',
    'Quran readiness should guide adab, listening, repeating, and parent check.',
  );
  assert(
    session.steps.every((step) => !step.guidance.toLowerCase().includes('ayah text')),
    'Quran readiness guidance should not include unverified Quran text.',
  );
  assert(!invalidAttempt.canSave, 'Quran readiness should not save before adab, listening, repeating, and parent check.');
  assert(invalidAttempt.message.includes('Prepare'), 'Invalid Quran readiness should explain the next required action.');
  assert(readyAttempt.canSave, 'Quran readiness should save after all supervised readiness steps.');
  assert(rejected.quranReadiness.sessions === 0, 'Invalid Quran readiness should not create session progress.');
  assert(rejected.flowersEarned === 0, 'Invalid Quran readiness should not award flowers.');
  assert(recorded.quranReadiness.sessions === 1, 'Readiness practice should persist session count.');
  assert(recorded.quranReadiness.listenedCount === 1, 'Readiness practice should persist listening count.');
  assert(recorded.quranReadiness.repeatedCount === 1, 'Readiness practice should persist repeat count.');
  assert(recorded.quranReadiness.parentChecks === 1, 'Readiness practice should persist parent checks.');
  assert(recorded.quranReadiness.lastPracticedDate === '2026-01-09', 'Readiness practice should persist practice date.');
  assert(recorded.quranReadiness.teacherReviewRequired, 'Readiness practice should keep teacher review required.');
  assert(Object.keys(recorded.surahsPracticed).length === 0, 'Readiness practice should not count as surah memorization.');
};

const testHarakatLessonService = () => {
  const beginnerPlan = createHarakatLessonPlan(createDefaultProgress());
  const foundationProgress = {
    ...createDefaultProgress(),
    lettersLearned: ['alif', 'ba', 'ta', 'tha', 'jeem', 'ha'],
  };
  const foundationPlan = createHarakatLessonPlan(foundationProgress);
  const recorded = recordHarakahPractice(foundationProgress, 'sukoon', new Date('2026-01-08T08:00:00Z'));

  assert(
    beginnerPlan.unlocked.map((item) => item.id).join(',') === 'fatha,kasra,damma',
    'Beginner harakat lesson should start with fatha, kasra, and damma.',
  );
  assert(beginnerPlan.locked[0]?.id === 'sukoon', 'Sukoon should be the next locked mark for beginners.');
  assert(beginnerPlan.target.id === 'fatha', 'Harakat lesson should choose the first unpracticed unlocked mark.');
  assert(beginnerPlan.examples.every((example) => example.display.includes(beginnerPlan.target.mark)), 'Examples should show the target mark.');
  assert(foundationPlan.unlocked.some((item) => item.id === 'sukoon'), 'Sukoon should unlock after six learned letters.');
  assert(foundationPlan.locked.some((item) => item.id === 'shadda'), 'Shadda should stay locked after six learned letters.');
  assert(recorded.harakahPractice.sukoon?.attempts === 1, 'Harakah practice should persist attempts.');
  assert(recorded.harakahPractice.sukoon?.lastPracticedDate === '2026-01-08', 'Harakah practice should persist practice date.');
  assert(recorded.harakatUnlocked.includes('sukoon'), 'Practicing an eligible harakah should keep it unlocked.');
};

const testPracticeWordService = () => {
  const lockedPlan = createPracticeWordPlan(createDefaultProgress());
  const readableProgress = {
    ...createDefaultProgress(),
    lettersLearned: ['ba', 'alif'],
  };
  const readerProgress = applyPlacementResult(createDefaultProgress(), {
    correctCount: 4,
    totalCount: 4,
    level: 'reader',
    recommendedStart: 'word-reading',
    masteredLetterIds: [],
  });
  const readablePlan = createPracticeWordPlan(readableProgress);
  const readerPlan = createPracticeWordPlan(readerProgress);

  assert(lockedPlan.currentWord.id === 'practice-bab', 'Practice word plan should start from the first word.');
  assert(!lockedPlan.currentReadable, 'Practice word plan should lock words until required letters are learned.');
  assert(
    lockedPlan.missingLetters.map((letter) => letter.id).join(',') === 'ba,alif',
    'Practice word plan should list missing prerequisite letters.',
  );
  assert(readablePlan.currentReadable, 'Practice word plan should unlock words when prerequisite letters are learned.');
  assert(readablePlan.currentWord.id === 'practice-bab', 'Practice word plan should select the first readable word.');
  assert(readablePlan.safeLabel === 'Practice words only. Not Quran text.', 'Practice word plan should keep non-Quran safety label.');
  assert(readablePlan.readableWords.every((word) => word.isQuranic === false), 'Readable practice words should never be labeled as Quran text.');
  assert(readerPlan.currentReadable, 'Reader placement should unlock practice word reading without backtracking to letter gates.');
  assert(readerPlan.missingLetters.length === 0, 'Reader placement practice words should not show missing prerequisite letters.');
};

const testLetterFormService = () => {
  const ba = getLetterById('ba');
  const alif = getLetterById('alif');

  if (!ba || !alif) {
    throw new Error('Expected ba and alif fixtures.');
  }

  const baChallenge = createLetterFormChallenge(ba);
  const alifChallenge = createLetterFormChallenge(alif);
  const correct = checkLetterFormAnswer(baChallenge.target.kind, baChallenge.target.kind);
  const incorrect = checkLetterFormAnswer('isolated', baChallenge.target.kind);

  assert(
    baChallenge.forms.map((form) => form.kind).join(',') === 'isolated,beginning,middle,end',
    'Letter form challenge should include the four required Arabic forms.',
  );
  assert(baChallenge.target.kind === 'beginning', 'Connected letters should start form practice with the beginning shape.');
  assert(baChallenge.options.some((option) => option.kind === baChallenge.target.kind), 'Form options should include the target form.');
  assert(alifChallenge.target.kind === 'middle', 'Right-joining-only letters should avoid duplicate isolated beginning form as the target.');
  assert(correct.correct, 'Letter form answer should pass when the selected form matches the target.');
  assert(!incorrect.correct, 'Letter form answer should fail when the selected form does not match the target.');
};

const testRoadmapService = () => {
  const roadmap = createCurriculumRoadmap(
    updateChildProfile(createDefaultProgress(), {
      displayName: 'Maryam',
      ageBand: '7-9',
      dailyGoalMinutes: 10,
    }),
  );

  assert(roadmap.thirtyDay.length === 4, 'Thirty-day roadmap should be grouped into four weekly steps.');
  assert(roadmap.ninetyDay.length === 3, 'Ninety-day roadmap should contain three monthly milestones.');
  assert(roadmap.yearly.length === 4, 'Yearly roadmap should contain four quarterly milestones.');
  assert(
    roadmap.thirtyDay[0].focus.includes('Arabic sounds'),
    'Beginner roadmap should start with Arabic sounds.',
  );
  assert(
    roadmap.yearly.some((item) => item.focus.includes('teacher review')),
    'Yearly roadmap should include teacher review for Quran practice.',
  );
};

const testReportService = () => {
  const progress = {
    ...updateChildProfile(createDefaultProgress(), {
      displayName: 'Amina',
      ageBand: '7-9',
      dailyGoalMinutes: 10,
    }),
    lettersLearned: ['alif', 'ba', 'ta', 'tha', 'jeem', 'ha'],
    lettersPracticed: ['alif', 'ba', 'ta', 'tha', 'jeem', 'ha'],
    gentleStreakDays: 4,
    starsEarned: 8,
    flowersEarned: 12,
    dailySessionsCompleted: {
      '2026-01-01': 2,
    },
    harakahPractice: {
      fatha: {
        attempts: 3,
        lastPracticedDate: '2026-01-01',
      },
    },
    surahMemorization: {
      112: {
        sessions: 2,
        listenedCount: 4,
        repeatedCount: 4,
        parentChecks: 1,
        lastPracticedDate: '2026-01-01',
        teacherReviewRequired: true,
      },
    },
    quranReadiness: {
      sessions: 3,
      listenedCount: 3,
      repeatedCount: 2,
      parentChecks: 2,
      lastPracticedDate: '2026-01-02',
      teacherReviewRequired: true,
    },
    surahsPracticed: {
      112: 3,
    },
  };
  const report = createParentProgressReport(progress);
  const printableReport = createPrintableParentReport(progress, new Date('2026-01-06T08:00:00Z'));
  const summary = summarizeProgress(progress);
  const certificate = getCertificateEligibility(progress);

  assert(report.childName === 'Amina', 'Parent report should use child profile name.');
  assert(report.highlights.some((item) => item.includes('6 Arabic letters')), 'Report should summarize learned letters.');
  assert(report.highlights.some((item) => item.includes('3 harakat')), 'Report should summarize harakat practice.');
  assert(report.highlights.some((item) => item.includes('3 Quran readiness')), 'Report should summarize Quran readiness sessions separately.');
  assert(report.highlights.some((item) => item.includes('2 supervised memorization')), 'Report should summarize supervised memorization.');
  assert(summary.dailySessionCount === 2, 'Progress summary should count completed daily sessions.');
  assert(summary.harakahPracticeCount === 3, 'Progress summary should count harakah practice attempts.');
  assert(summary.quranReadinessSessionCount === 3, 'Progress summary should count Quran readiness sessions.');
  assert(summary.memorizationSessionCount === 2, 'Progress summary should count memorization sessions.');
  assert(summary.parentCheckCount === 3, 'Progress summary should count parent checks across Quran readiness and memorization.');
  assert(report.nextFocus.includes('letter forms'), 'Report should include a concrete next focus.');
  assert(certificate.eligible, 'Six learned letters should unlock an Arabic foundation certificate.');
  assert(certificate.title === 'Arabic Foundation Certificate', 'Certificate should have a parent-friendly title.');
  assert(printableReport.generatedDate === '2026-01-06', 'Printable report should include a stable generated date.');
  assert(printableReport.title === "Amina's Quran Garden progress report", 'Printable report should use the child profile name in the title.');
  assert(printableReport.sections.some((section) => section.heading === 'Learning snapshot'), 'Printable report should include a learning snapshot section.');
  assert(printableReport.sections.some((section) => section.heading === 'Priority insight'), 'Printable report should include a priority insight section.');
  assert(
    printableReport.sections.some((section) => section.lines.some((line) => line.includes('qualified Quran teacher'))),
    'Printable report should include Quran teacher-review guidance.',
  );
  assert(printableReport.certificateTitle === 'Arabic Foundation Certificate', 'Printable report should include certificate title.');
  assert(printableReport.shareText.includes('No Quran text, recordings, or contact details are included.'), 'Printable report should be privacy-safe for sharing.');
};

const testSpeakingPracticeService = () => {
  const letterPrompt = createSpeakingPrompt({
    targetType: 'letter',
    targetId: 'ba',
    displayText: 'ب',
    audioKey: 'letters/ba',
  });
  const quranPrompt = createSpeakingPrompt({
    targetType: 'surah',
    targetId: '112',
    displayText: 'Al-Ikhlas',
  });
  const earlyFeedback = evaluateSpeakingAttempt({
    targetType: 'letter',
    targetId: 'ba',
    listenedCount: 0,
    repeatedCount: 1,
    selfRating: 'easy',
  });
  const carefulFeedback = evaluateSpeakingAttempt({
    targetType: 'letter',
    targetId: 'ba',
    listenedCount: 2,
    repeatedCount: 2,
    selfRating: 'okay',
  });
  const quranFeedback = evaluateSpeakingAttempt({
    targetType: 'surah',
    targetId: '112',
    listenedCount: 2,
    repeatedCount: 2,
    selfRating: 'easy',
  });
  const rejectedProgress = recordSpeakingPractice(createDefaultProgress(), {
    targetType: 'letter',
    targetId: 'ba',
    feedback: earlyFeedback,
  }, new Date('2026-01-04T08:00:00Z'));
  const progress = recordSpeakingPractice(createDefaultProgress(), {
    targetType: 'letter',
    targetId: 'ba',
    feedback: carefulFeedback,
  }, new Date('2026-01-04T08:00:00Z'));

  assert(letterPrompt.safetyLabel === 'Practice sound only', 'Letter speaking prompt should stay in practice mode.');
  assert(quranPrompt.safetyLabel === 'Teacher review required', 'Quran speaking prompt should require teacher review.');
  assert(!earlyFeedback.canCountForPractice, 'Speaking attempt should not count before listening.');
  assert(carefulFeedback.canCountForPractice, 'Careful listen-repeat attempt should count for practice.');
  assert(quranFeedback.teacherReviewRecommended, 'Quran speaking feedback should recommend teacher review.');
  assert(Object.keys(rejectedProgress.speakingPractice).length === 0, 'Uncountable speaking practice should not create progress.');
  assert(rejectedProgress.flowersEarned === 0, 'Uncountable speaking practice should not award flowers.');
  assert(rejectedProgress.lastPracticeDate === undefined, 'Uncountable speaking practice should not update daily practice date.');
  assert(progress.speakingPractice['letter:ba']?.attempts === 1, 'Speaking practice should persist attempt count.');
  assert(progress.speakingPractice['letter:ba']?.lastPracticedDate === '2026-01-04', 'Speaking practice should persist practice date.');
};


const testParentGateService = () => {
  const challenge = createParentGateChallenge('amina');

  assert(challenge.question.length > 0, 'Parent gate challenge should include a question.');
  assert(challenge.answer > 0, 'Parent gate challenge should include a positive numeric answer.');
  assert(validateParentGateAnswer(challenge.answer.toString(), challenge), 'Parent gate should accept the correct answer.');
  assert(!validateParentGateAnswer((challenge.answer + 1).toString(), challenge), 'Parent gate should reject the wrong answer.');
};

const testCurriculumService = () => {
  const progress = applyPlacementResult(
    updateChildProfile(createDefaultProgress(), {
      displayName: 'Yusuf',
      ageBand: '10-12',
      dailyGoalMinutes: 10,
    }),
    {
      correctCount: 6,
      totalCount: 8,
      level: 'reader',
      recommendedStart: 'word-reading',
      masteredLetterIds: [],
    },
  );
  const curriculum = getCurriculumPlan(progress);

  assert(curriculum.ageBand === '10-12', 'Curriculum should use the child profile age band.');
  assert(curriculum.arabicStage.id === 'word-reading', 'Reader placement should select word reading.');
  assert(curriculum.quranStage.id === 'quran-readiness', 'Quran stage should begin with verified-content-safe readiness.');
  assert(curriculum.weeklyBalance.arabicMinutes > curriculum.weeklyBalance.quranMinutes, 'Early plan should prioritize Arabic foundations.');
};

const testRewardService = () => {
  const emptyStatuses = getMilestoneBadgeStatuses(createDefaultProgress());
  const progress = {
    ...createDefaultProgress(),
    lettersLearned: ['alif', 'ba', 'ta', 'tha', 'jeem'],
    gentleStreakDays: 3,
    quranReadiness: {
      sessions: 1,
      listenedCount: 1,
      repeatedCount: 1,
      parentChecks: 1,
      lastPracticedDate: '2026-01-04',
      teacherReviewRequired: true,
    },
  };
  const badges = getEarnedMilestoneBadges(progress);
  const statuses = getMilestoneBadgeStatuses(progress);
  const badgeIds = badges.map((badge) => badge.id);

  assert(emptyStatuses.length === 3, 'Milestone statuses should include earned and upcoming badges.');
  assert(emptyStatuses[0]?.earned === false, 'Milestone statuses should mark unearned badges.');
  assert(emptyStatuses[0]?.progressLabel === '0/5 letters', 'Milestone statuses should show concrete letter progress.');
  assert(emptyStatuses[1]?.progressLabel === '0/3 gentle days', 'Milestone statuses should show calm streak progress.');
  assert(emptyStatuses[2]?.progressLabel === 'Not started', 'Milestone statuses should show Quran readiness progress without pressure.');
  assert(badgeIds.includes('first-five-letters'), 'Five learned letters should earn the first-five badge.');
  assert(badgeIds.includes('steady-practice'), 'Three gentle practice days should earn the steady-practice badge.');
  assert(badgeIds.includes('quran-readiness-care'), 'Surah practice should earn a respectful Quran readiness badge.');
  assert(statuses.every((status) => status.earned), 'Milestone statuses should mark earned badges when criteria are met.');
  assert(statuses.find((status) => status.id === 'quran-readiness-care')?.progressLabel === 'Readiness practiced', 'Quran readiness badge progress should stay respectful.');
  assert(
    badges.every((badge) => String(badge.tone) !== 'competitive'),
    'Milestone badges should avoid competitive reward framing.',
  );
};

const testTraceValidation = () => {
  const shortTrace = evaluateTrace(
    [
      { x: 10, y: 10 },
      { x: 14, y: 12 },
    ],
    { width: 180, height: 180 },
  );

  const completeTrace = evaluateTrace(
    Array.from({ length: 18 }, (_, index) => ({
      x: 18 + index * 7,
      y: 28 + Math.sin(index / 2) * 22 + index * 3,
    })),
    { width: 180, height: 180 },
  );

  assert(!shortTrace.complete, 'Very short traces should not complete the tracing activity.');
  assert(shortTrace.feedbackKey === 'traceKeepGoing', 'Short traces should ask the child to keep going.');
  assert(completeTrace.complete, 'Long traces with movement and coverage should complete the activity.');
  assert(completeTrace.feedbackKey === 'traceComplete', 'Complete traces should return completion feedback.');
};

const testAccessibilityDefaults = () => {
  const defaults = getTextScalingDefaults();
  const standardProgress = createDefaultProgress();
  const supportedProgress = updateSettings(standardProgress, { readingSupportEnabled: true });
  const readingSupport = getReadingSupportDefaults(supportedProgress.settings);
  const standardTextProps = createReadableTextProps(standardProgress.settings, 20);
  const supportedTextProps = createReadableTextProps(supportedProgress.settings, 20);

  assert(defaults.allowFontScaling, 'Text scaling should remain enabled for accessibility.');
  assert(defaults.maxFontSizeMultiplier >= 1.3, 'Text scaling should allow a meaningful accessibility increase.');
  assert(standardProgress.settings.readingSupportEnabled === false, 'Reading support should be off by default.');
  assert(supportedProgress.settings.readingSupportEnabled, 'Reading support should be parent-controlled.');
  assert(readingSupport.maxFontSizeMultiplier >= 1.4, 'Reading support should allow larger text scaling.');
  assert(readingSupport.lineHeightMultiplier >= 1.15, 'Reading support should increase line height.');
  assert(readingSupport.letterSpacing === 0, 'Reading support should not use negative letter spacing.');
  assert(standardTextProps.maxFontSizeMultiplier === 1.3, 'Standard readable text should use the default text scaling cap.');
  assert(standardTextProps.style.lineHeight === 20, 'Standard readable text should preserve base line height.');
  assert(supportedTextProps.maxFontSizeMultiplier === 1.45, 'Supported readable text should use the larger parent-controlled cap.');
  assert(supportedTextProps.style.lineHeight === 24, 'Supported readable text should increase rounded line height.');
  assert(supportedTextProps.style.letterSpacing === 0, 'Supported readable text should keep neutral letter spacing.');
};

const testSensoryFeedbackPolicy = () => {
  const defaults = createDefaultProgress();
  const reduced = updateSettings(defaults, { reduceSoundEffects: true });
  const muted = updateSettings(defaults, { audioEnabled: false });

  assert(shouldUseSensoryFeedback(defaults.settings), 'Sensory feedback should be available by default.');
  assert(!shouldUseSensoryFeedback(reduced.settings), 'Reduced sound effects should also suppress haptics.');
  assert(!shouldUseSensoryFeedback(muted.settings), 'Disabled audio should suppress sensory feedback.');
  assert(canPlayFeedbackAudio('beautifulEffort', defaults.settings), 'Known feedback audio should play when parent settings allow it.');
  assert(!canPlayFeedbackAudio('beautifulEffort', reduced.settings), 'Reduced sound effects should suppress feedback audio.');
  assert(!canPlayFeedbackAudio('beautifulEffort', muted.settings), 'Disabled audio should suppress feedback audio.');
  assert(!canPlayFeedbackAudio('unknown', defaults.settings), 'Unknown feedback keys should not play audio.');
};

const testReminderService = () => {
  const defaultProgress = createDefaultProgress();
  const enabledProgress = updateSettings(defaultProgress, {
    reminderEnabled: true,
    reminderTime: '18:30',
    reminderDays: ['mon', 'wed'],
  });
  const practicedToday = markLetterPracticed(enabledProgress, 'ba', new Date('2026-01-05T08:00:00Z'));
  const defaultPolicy = createReminderPolicy(defaultProgress);
  const enabledPolicy = createReminderPolicy(enabledProgress);
  const dayOptions = getReminderDayOptions(enabledProgress);
  const timeOptions = getReminderTimeOptions(enabledProgress);

  assert(!defaultPolicy.enabled, 'Practice reminders should be off by default.');
  assert(defaultPolicy.description.includes('off'), 'Default reminder policy should explain that reminders are off.');
  assert(enabledPolicy.enabled, 'Parent-enabled reminder policy should be enabled.');
  assert(enabledPolicy.localTime === '18:30', 'Reminder policy should preserve parent-selected local time.');
  assert(enabledPolicy.description.includes('No streak loss'), 'Reminder policy should avoid pressure language.');
  assert(dayOptions.map((option) => option.day).join(',') === 'mon,tue,wed,thu,fri,sat,sun', 'Reminder day options should stay in week order.');
  assert(dayOptions.filter((option) => option.selected).map((option) => option.day).join(',') === 'mon,wed', 'Reminder day options should mark parent-selected days.');
  assert(dayOptions[0]?.label === 'Mon', 'Reminder day options should provide short labels for compact parent controls.');
  assert(timeOptions.some((option) => option.localTime === '18:30' && option.selected), 'Reminder time options should include the parent-selected time.');
  assert(toggleReminderDay(['mon', 'wed'], 'wed').join(',') === 'mon', 'Reminder day toggling should remove selected days.');
  assert(toggleReminderDay(['mon'], 'mon').join(',') === 'mon', 'Reminder day toggling should keep at least one selected day.');
  assert(toggleReminderDay(['mon'], 'fri').join(',') === 'mon,fri', 'Reminder day toggling should add new days in week order.');
  assert(!shouldShowPracticeReminder(enabledProgress, new Date('2026-01-05T18:00:00Z')), 'Reminder should not show before the parent-selected time.');
  assert(shouldShowPracticeReminder(enabledProgress, new Date('2026-01-05T18:45:00Z')), 'Reminder should show after the parent-selected time on selected days.');
  assert(!shouldShowPracticeReminder(enabledProgress, new Date('2026-01-06T18:45:00Z')), 'Reminder should not show on unselected days.');
  assert(!shouldShowPracticeReminder(practicedToday, new Date('2026-01-05T18:45:00Z')), 'Reminder should not show after practice is already logged today.');
};

const testGameLogic = () => {
  assert(checkLetterAnswer('ba', 'ba').correct, 'Letter answer should pass when ids match.');
  assert(!checkLetterAnswer('ta', 'ba').correct, 'Letter answer should fail when ids differ.');
  assert(checkTextAnswer('Alif', 'Alif').correct, 'Text answer should pass when values match.');
  assert(checkHarakahAnswer('fatha', 'fatha').correct, 'Harakah answer should pass when ids match.');
};

const testContentVerification = () => {
  const placeholder = placeholderSurahs[0];
  const verifiedSurah = {
    surahNumber: 112,
    surahNameArabic: 'Al-Ikhlas',
    surahNameEnglish: 'Al-Ikhlas',
    ayahs: [
      {
        ayahNumber: 1,
        arabicText: 'verified arabic text',
        translation: 'verified translation',
        transliteration: 'verified transliteration',
        audioKey: 'surahs/112/001',
        verifiedSource: {
          sourceName: 'Reviewed Mushaf source',
          sourceReference: 'Checksum abc123',
        },
        reviewStatus: 'verified' as const,
      },
    ],
    verification: {
      status: 'verified' as const,
      sourceName: 'Reviewed Mushaf source',
      sourceReference: 'Checksum abc123',
      verifiedBy: 'Qualified reviewer',
      verifiedDate: '2026-01-01',
    },
  };
  const placeholderChecklist = createQuranReleaseChecklist(placeholder);
  const verifiedChecklist = createQuranReleaseChecklist(verifiedSurah);
  const incompleteSourceAyah = {
    ayahNumber: 1,
    arabicText: 'verified arabic text',
    translation: 'verified translation',
    transliteration: 'verified transliteration',
    audioKey: 'surahs/112/001',
    verifiedSource: {
      sourceName: 'Reviewed Mushaf source',
      sourceReference: '',
    },
    reviewStatus: 'verified' as const,
  };

  assert(!isVerified(placeholder.verification), 'Placeholder verification should not be treated as verified.');
  assert(!canDisplayAyahAsFinal(incompleteSourceAyah), 'Ayah display should require source reference metadata.');
  assert(!canPublishQuranContent(placeholder), 'Placeholder Quran content should be blocked from production use.');
  assert(!placeholderChecklist.canRelease, 'Placeholder Quran content should fail release checklist.');
  assert(
    placeholderChecklist.blockers.includes('Verified Mushaf source metadata is missing.'),
    'Release checklist should explain missing source metadata.',
  );
  assert(verifiedChecklist.canRelease, 'Verified Quran content should pass release checklist.');
  assert(verifiedChecklist.blockers.length === 0, 'Verified Quran content should have no release blockers.');
};

const createReviewedMockBundle = (): QuranContentBundle => ({
  source: {
    sourceName: 'Reviewed Mushaf source',
    sourceReference: 'Internal source package 2026-01',
    checksum: 'sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    licenseNote: 'Text source approved for app use.',
  },
  reviewers: [
    {
      name: 'Qualified Quran teacher',
      role: 'quran_teacher',
      reviewedDate: '2026-01-05',
    },
  ],
  audioLicenseNote: 'Certified recitation audio licensed for app use.',
  surahs: [
    {
      surahNumber: 112,
      surahNameArabic: 'Reviewed Surah Name',
      surahNameEnglish: 'Al-Ikhlas',
      ayahs: [
        {
          ayahNumber: 1,
          arabicText: 'verified arabic sample',
          translation: 'verified translation sample',
          transliteration: 'verified transliteration sample',
          audioKey: 'surahs/112/001',
          verifiedSource: {
            sourceName: 'Reviewed Mushaf source',
            sourceReference: 'Internal source package 2026-01',
          },
          reviewStatus: 'verified' as const,
        },
      ],
      verification: {
        status: 'verified' as const,
        sourceName: 'Reviewed Mushaf source',
        sourceReference: 'Internal source package 2026-01',
        verifiedBy: 'Qualified Quran teacher',
        verifiedDate: '2026-01-05',
      },
    },
  ],
});

const testQuranImportRejectsIncompleteBundle = () => {
  const result = validateQuranContentBundle({
    source: {
      sourceName: '',
      sourceReference: '',
      checksum: '',
      licenseNote: '',
    },
    reviewers: [],
    audioLicenseNote: '',
    surahs: [],
  });

  assert(!result.readyForRelease, 'Incomplete Quran import bundle should not be release-ready.');
  assert(result.blockers.includes('Verified Mushaf source name is required.'), 'Import should require a verified source name.');
  assert(result.blockers.includes('Bundle source checksum is required.'), 'Import should require a source checksum.');
  assert(result.blockers.includes('At least one qualified Quran reviewer is required.'), 'Import should require a qualified Quran reviewer.');
  assert(result.blockers.includes('Certified recitation audio license is required.'), 'Import should require certified recitation audio licensing.');
  assert(result.blockers.includes('At least one surah must be included in the import bundle.'), 'Import should require surah content.');
};

const testQuranImportRejectsMalformedChecksum = () => {
  const bundle = createReviewedMockBundle();
  bundle.source.checksum = 'md5:abc123';

  const result = validateQuranContentBundle(bundle);

  assert(!result.readyForRelease, 'Quran import should reject malformed source checksums.');
  assert(
    result.blockers.some((blocker) => blocker.includes('sha256 checksum')),
    'Quran import should explain the required checksum format.',
  );
};

const testQuranImportRejectsInvalidReviewDates = () => {
  const bundle = createReviewedMockBundle();
  bundle.reviewers[0].reviewedDate = 'next week';
  bundle.surahs[0].verification.verifiedDate = '2026/01/05';

  const result = validateQuranContentBundle(bundle);

  assert(!result.readyForRelease, 'Quran import should reject non-auditable review dates.');
  assert(
    result.blockers.some((blocker) => blocker.includes('Reviewer Qualified Quran teacher review date must use YYYY-MM-DD')),
    'Quran import should explain invalid reviewer date format.',
  );
  assert(
    result.blockers.some((blocker) => blocker.includes('Surah 112: verification date must use YYYY-MM-DD')),
    'Quran import should explain invalid surah verification date format.',
  );
};

const testQuranImportAcceptsReviewedBundle = () => {
  const bundle = createReviewedMockBundle();
  const result = validateQuranContentBundle(bundle);
  const manifest = createReviewManifestFromBundle(bundle);

  assert(result.readyForRelease, 'Reviewed Quran import bundle should be release-ready.');
  assert(result.blockers.length === 0, 'Reviewed Quran import bundle should have no blockers.');
  assert(manifest.readyForRelease, 'Review manifest should preserve release readiness.');
  assert(manifest.surahCount === 1, 'Review manifest should count imported surahs.');
  assert(manifest.ayahCount === 1, 'Review manifest should count imported ayahs.');
  assert(manifest.qualifiedReviewerCount === 1, 'Review manifest should count qualified Quran reviewers.');
  assert(
    manifest.source.checksum === 'sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    'Review manifest should preserve source checksum.',
  );
};

const testQuranImportRejectsMismatchedAudioKey = () => {
  const bundle = createReviewedMockBundle();
  bundle.surahs[0].ayahs[0].audioKey = 'surahs/113/001';

  const result = validateQuranContentBundle(bundle);

  assert(!result.readyForRelease, 'Quran import should reject ayah audio keys that do not match surah and ayah.');
  assert(
    result.blockers.some((blocker) => blocker.includes('audio key must be surahs/112/001')),
    'Quran import should explain the expected ayah audio key format.',
  );
};

const testQuranImportRejectsMismatchedSourceMetadata = () => {
  const bundle = createReviewedMockBundle();
  bundle.surahs[0].verification.sourceName = 'Different source';
  bundle.surahs[0].ayahs[0].verifiedSource.sourceReference = 'Different source reference';

  const result = validateQuranContentBundle(bundle);

  assert(!result.readyForRelease, 'Quran import should reject source metadata that does not match the bundle source.');
  assert(
    result.blockers.some((blocker) => blocker.includes('surah source metadata must match the bundle source')),
    'Quran import should explain mismatched surah source metadata.',
  );
  assert(
    result.blockers.some((blocker) => blocker.includes('ayah source metadata must match the bundle source')),
    'Quran import should explain mismatched ayah source metadata.',
  );
};

const testQuranImportRejectsSkippedAyahNumbers = () => {
  const bundle = createReviewedMockBundle();
  bundle.surahs[0].ayahs.push({
    ayahNumber: 3,
    arabicText: 'verified arabic sample 3',
    translation: 'verified translation sample 3',
    transliteration: 'verified transliteration sample 3',
    audioKey: 'surahs/112/003',
    verifiedSource: {
      sourceName: 'Reviewed Mushaf source',
      sourceReference: 'Internal source package 2026-01',
    },
    reviewStatus: 'verified' as const,
  });

  const result = validateQuranContentBundle(bundle);

  assert(!result.readyForRelease, 'Quran import should reject skipped ayah numbers.');
  assert(
    result.blockers.some((blocker) => blocker.includes('ayah numbers must be contiguous from 1')),
    'Quran import should explain the expected ayah numbering sequence.',
  );
};

const testQuranImportRequirements = () => {
  const requirements = getQuranImportRequirements();

  assert(
    requirements.some((requirement) => requirement.id === 'source-checksum' && requirement.required),
    'Import requirements should include source checksum.',
  );
  assert(
    requirements.some((requirement) => requirement.id === 'qualified-reviewer' && requirement.required),
    'Import requirements should include qualified reviewer.',
  );
  assert(
    requirements.some((requirement) => requirement.id === 'audio-license' && requirement.required),
    'Import requirements should include audio license.',
  );
};

const testQuranImportReportFormatting = () => {
  const failingReport = formatQuranImportValidationReport({
    sourceLabel: 'content/quran/incomplete.bundle.json',
    validation: validateQuranContentBundle({
      source: {
        sourceName: '',
        sourceReference: '',
        checksum: '',
        licenseNote: '',
      },
      reviewers: [],
      audioLicenseNote: '',
      surahs: [],
    }),
  });
  const passingReport = formatQuranImportValidationReport({
    sourceLabel: 'content/quran/reviewed-sample.bundle.json',
    validation: validateQuranContentBundle(createReviewedMockBundle()),
  });

  assert(failingReport.exitCode === 1, 'Failing Quran import report should use exit code one.');
  assert(failingReport.lines[0]?.includes('content/quran/incomplete.bundle.json') ?? false, 'Report should include bundle path.');
  assert(failingReport.lines.some((line) => line.includes('BLOCKER')), 'Failing report should label blockers.');
  assert(passingReport.exitCode === 0, 'Passing Quran import report should use exit code zero.');
  assert(passingReport.lines.some((line) => line.includes('ready for release review')), 'Passing report should say the bundle is ready for review.');
};

const testAnalyticsRequiresParentOptIn = () => {
  const progress = createDefaultProgress();
  const event = createSafeAnalyticsEvent(progress, {
    name: 'lesson_completed',
    area: 'arabic',
    targetId: 'ba',
  }, new Date('2026-01-06T08:00:00Z'));
  const consent = getAnalyticsConsentSummary(progress.settings);

  assert(progress.settings.analyticsEnabled === false, 'Analytics should be disabled by default for child privacy.');
  assert(event === null, 'Analytics event should not be created before parent opt-in.');
  assert(!consent.enabled, 'Consent summary should report analytics as disabled.');
};

const testAnalyticsStripsUnsafeChildPayload = () => {
  const progress = updateSettings(
    updateChildProfile(createDefaultProgress(), {
      displayName: 'Amina',
      ageBand: '7-9',
      dailyGoalMinutes: 8,
    }),
    { analyticsEnabled: true },
  );
  const event = createSafeAnalyticsEvent(progress, {
    name: 'speaking_practice_recorded',
    area: 'quran',
    targetId: 'surah-112',
    metadata: {
      durationSeconds: 22,
      counted: true,
      displayName: 'Amina',
      quranText: 'do not collect',
      ayahText: 'do not collect',
      translation: 'do not collect',
      transliteration: 'do not collect',
      recordingUri: 'file:///child-recording.m4a',
    },
  }, new Date('2026-01-06T08:00:00Z'));

  assert(event !== null, 'Analytics event should be created after parent opt-in.');
  assert(event?.timestamp === '2026-01-06T08:00:00.000Z', 'Analytics event should use supplied timestamp.');
  assert(event?.ageBand === '7-9', 'Analytics event should include age band, not child name.');
  assert(event?.metadata.durationSeconds === 22, 'Analytics event should preserve safe numeric metadata.');
  assert(event?.metadata.counted === true, 'Analytics event should preserve safe boolean metadata.');
  assert(!('displayName' in (event?.metadata ?? {})), 'Analytics metadata should strip child names.');
  assert(!('quranText' in (event?.metadata ?? {})), 'Analytics metadata should strip Quran text.');
  assert(!('ayahText' in (event?.metadata ?? {})), 'Analytics metadata should strip ayah text.');
  assert(!('translation' in (event?.metadata ?? {})), 'Analytics metadata should strip translations.');
  assert(!('transliteration' in (event?.metadata ?? {})), 'Analytics metadata should strip transliteration.');
  assert(!('recordingUri' in (event?.metadata ?? {})), 'Analytics metadata should strip recording references.');
};

const testAnalyticsDropsNonPrimitiveMetadata = () => {
  const progress = updateSettings(createDefaultProgress(), { analyticsEnabled: true });
  const event = createSafeAnalyticsEvent(progress, {
    name: 'lesson_completed',
    area: 'arabic',
    targetId: 'ba',
    metadata: {
      durationSeconds: 18,
      note: '  retry round  ',
      nested: {
        childName: 'Amina',
        ayahText: 'do not collect',
      },
      attempts: [1, 2, 3],
    } as any,
  }, new Date('2026-01-06T08:00:00Z'));

  assert(event !== null, 'Analytics event should be created after parent opt-in.');
  assert(event?.metadata.durationSeconds === 18, 'Analytics should preserve safe numeric metadata.');
  assert(event?.metadata.note === 'retry round', 'Analytics should trim safe string metadata.');
  assert(!('nested' in (event?.metadata ?? {})), 'Analytics metadata should drop nested objects.');
  assert(!('attempts' in (event?.metadata ?? {})), 'Analytics metadata should drop arrays.');
};

const testLearningInsightsPrioritizeTeacherReview = () => {
  const practiced = markSurahPracticed(
    markLetterPracticed(createDefaultProgress(), 'ba', new Date('2026-01-01T08:00:00Z')),
    112,
    new Date('2026-01-01T08:00:00Z'),
  );
  const progress = {
    ...practiced,
    speakingPractice: {
      'surah:112': {
        attempts: 2,
        countedAttempts: 2,
        lastPracticedDate: '2026-01-01',
        teacherReviewRecommended: true,
      },
    },
  };
  const insights = createLearningInsights(progress, new Date('2026-01-02T08:00:00Z'));
  const priority = getPriorityInsight(progress, new Date('2026-01-02T08:00:00Z'));

  assert(insights.some((insight) => insight.id === 'teacher-recitation-review'), 'Insights should flag teacher review for Quran speaking practice.');
  assert(insights.some((insight) => insight.id === 'arabic-review-due'), 'Insights should flag due Arabic review.');
  assert(insights.some((insight) => insight.id === 'quran-revision-due'), 'Insights should flag due Quran revision.');
  assert(priority?.id === 'teacher-recitation-review', 'Teacher review should be the highest-priority insight.');
  assert(Boolean(priority?.action.includes('qualified teacher')), 'Teacher review insight should route to a qualified teacher.');
};

const testLearningInsightsSeparateArabicSpeakingReview = () => {
  const hardArabicFeedback = evaluateSpeakingAttempt({
    targetType: 'letter',
    targetId: 'ba',
    listenedCount: 1,
    repeatedCount: 1,
    selfRating: 'hard',
  });
  const progress = recordSpeakingPractice(createDefaultProgress(), {
    targetType: 'letter',
    targetId: 'ba',
    feedback: hardArabicFeedback,
  }, new Date('2026-01-02T08:00:00Z'));
  const insights = createLearningInsights(progress, new Date('2026-01-02T08:00:00Z'));

  assert(insights.some((insight) => insight.id === 'arabic-speaking-review'), 'Insights should flag hard Arabic speaking practice separately.');
  assert(!insights.some((insight) => insight.id === 'teacher-recitation-review'), 'Arabic speaking review should not be mislabeled as Quran recitation review.');
  assert(insights.find((insight) => insight.id === 'arabic-speaking-review')?.severity === 'attention', 'Arabic speaking review should be calm attention, not urgent Quran review.');
};

const testLearningInsightsFlagQuranReadinessTeacherReview = () => {
  const progress = recordQuranReadinessPractice(createDefaultProgress(), {
    adabReady: true,
    listened: true,
    repeated: true,
    parentChecked: true,
  }, new Date('2026-01-02T08:00:00Z'));
  const insights = createLearningInsights(progress, new Date('2026-01-02T08:00:00Z'));
  const insight = insights.find((item) => item.id === 'quran-readiness-teacher-review');

  assert(Boolean(insight), 'Insights should flag teacher review after Quran readiness practice.');
  assert(insight?.severity === 'attention', 'Quran readiness teacher review should be calm attention, not urgent failure.');
  assert(Boolean(insight?.action.includes('qualified teacher')), 'Quran readiness insight should route to a qualified teacher.');
};

const testLearningInsightsFlagMemorizationTeacherReview = () => {
  const progress = recordMemorizationPractice(createDefaultProgress(), {
    surahNumber: 112,
    listenedCount: 2,
    repeatedCount: 2,
    parentChecked: true,
  }, new Date('2026-01-02T08:00:00Z'));
  const insights = createLearningInsights(progress, new Date('2026-01-02T08:00:00Z'));
  const insight = insights.find((item) => item.id === 'memorization-teacher-review');

  assert(Boolean(insight), 'Insights should flag teacher review after supervised memorization practice.');
  assert(insight?.area === 'quran', 'Memorization teacher review should be categorized as Quran work.');
  assert(insight?.severity === 'attention', 'Memorization teacher review should be calm attention, not urgent failure.');
  assert(Boolean(insight?.detail.includes('1 supervised memorization')), 'Memorization insight should summarize supervised practice count.');
  assert(Boolean(insight?.action.includes('qualified Quran teacher')), 'Memorization insight should route to a qualified Quran teacher.');
};

const testLearningInsightsDefaultToSteadyProgress = () => {
  const insights = createLearningInsights(createDefaultProgress(), new Date('2026-01-02T08:00:00Z'));

  assert(insights.length === 1, 'Default insight state should show one calm status message.');
  assert(insights[0]?.id === 'steady-progress', 'Default insight should encourage steady practice.');
  assert(insights[0]?.severity === 'info', 'Default insight should not create urgency.');
};

const testLearningAudioAssets = () => {
  const audioKeys = [
    ...arabicLetters.map((letter) => letter.audioKey),
    ...practiceWords.map((word) => word.audioKey),
    'ui/great-job',
    'ui/try-again',
    'ui/you-found-letter',
    'ui/beautiful-effort',
    'ui/keep-practicing',
  ];

  for (const audioKey of audioKeys) {
    const filePath = path.join(process.cwd(), 'assets', 'audio', `${audioKey}.mp3`);
    assert(existsSync(filePath), `Missing generated audio asset for ${audioKey}.`);
    assert(statSync(filePath).size > 1024, `Generated audio asset for ${audioKey} should not be empty.`);
  }
};

const run = async () => {
  testArabicLetters();
  await testProgressService();
  testLearningPlanService();
  testDailySessionService();
  testRevisionService();
  testMemorizationService();
  testQuranReadinessService();
  testHarakatLessonService();
  testPracticeWordService();
  testLetterFormService();
  testRoadmapService();
  testReportService();
  testSpeakingPracticeService();
  testParentGateService();
  testCurriculumService();
  testRewardService();
  testTraceValidation();
  testAccessibilityDefaults();
  testSensoryFeedbackPolicy();
  testReminderService();
  testGameLogic();
  testContentVerification();
  testQuranImportRejectsIncompleteBundle();
  testQuranImportRejectsMalformedChecksum();
  testQuranImportRejectsInvalidReviewDates();
  testQuranImportAcceptsReviewedBundle();
  testQuranImportRejectsMismatchedAudioKey();
  testQuranImportRejectsMismatchedSourceMetadata();
  testQuranImportRejectsSkippedAyahNumbers();
  testQuranImportRequirements();
  testQuranImportReportFormatting();
  testAnalyticsRequiresParentOptIn();
  testAnalyticsStripsUnsafeChildPayload();
  testAnalyticsDropsNonPrimitiveMetadata();
  testLearningInsightsPrioritizeTeacherReview();
  testLearningInsightsSeparateArabicSpeakingReview();
  testLearningInsightsFlagQuranReadinessTeacherReview();
  testLearningInsightsFlagMemorizationTeacherReview();
  testLearningInsightsDefaultToSteadyProgress();
  testLearningAudioAssets();
  console.log('All Quran Garden tests passed.');
};

void run();
