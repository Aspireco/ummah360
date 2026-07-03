import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';
import { ReadableText as Text } from '@/components/ReadableText';
import { Screen } from '@/components/Screen';
import { SectionPanel } from '@/components/SectionPanel';
import { VerificationBadge } from '@/components/VerificationBadge';
import { placeholderSurahs } from '@/data/surahs.placeholder';
import { translate } from '@/i18n';
import { getAnalyticsConsentSummary } from '@/services/analyticsService';
import { getCurriculumPlan } from '@/services/curriculumService';
import { createLearningInsights } from '@/services/learningInsightService';
import { createParentGateChallenge, validateParentGateAnswer } from '@/services/parentGateService';
import { getDailyGoalOptions, summarizeProgress } from '@/services/progressService';
import { getQuranImportRequirements } from '@/services/quranImportService';
import { createQuranReleaseChecklist } from '@/services/quranReleaseService';
import {
  createReminderPolicy,
  getReminderDayOptions,
  getReminderTimeOptions,
  toggleReminderDay,
} from '@/services/reminderService';
import { createSurahRevisionQueue, createRevisionQueue } from '@/services/revisionService';
import { createCurriculumRoadmap } from '@/services/roadmapService';
import { createParentProgressReport, createPrintableParentReport, getCertificateEligibility } from '@/services/reportService';
import { useProgress } from '@/store/progressStore';
import { colors, radii, spacing, typography } from '@/theme/theme';
import type { AgeBand, ReminderDay, UiLanguage } from '@/types/progress';

const ageBands: AgeBand[] = ['4-6', '7-9', '10-12'];

export const ParentAreaScreen = () => {
  const { progress, reset, setProfile, setSettings } = useProgress();
  const [answer, setAnswer] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [message, setMessage] = useState('');
  const [profileName, setProfileName] = useState(progress.profile?.displayName ?? 'Learner');
  const [profileAgeBand, setProfileAgeBand] = useState<AgeBand>(progress.profile?.ageBand ?? '7-9');
  const t = (key: Parameters<typeof translate>[0]) => translate(key, progress.settings.language);
  const summary = summarizeProgress(progress);
  const curriculum = getCurriculumPlan(progress);
  const revisionQueue = createRevisionQueue(progress);
  const surahRevisionQueue = createSurahRevisionQueue(progress);
  const roadmap = createCurriculumRoadmap(progress);
  const parentReport = createParentProgressReport(progress);
  const printableReport = createPrintableParentReport(progress);
  const certificate = getCertificateEligibility(progress);
  const quranImportRequirements = getQuranImportRequirements();
  const analyticsConsent = getAnalyticsConsentSummary(progress.settings);
  const learningInsights = createLearningInsights(progress);
  const reminderPolicy = createReminderPolicy(progress);
  const reminderDayOptions = getReminderDayOptions(progress);
  const reminderTimeOptions = getReminderTimeOptions(progress);
  const dailyGoalOptions = getDailyGoalOptions(progress);
  const challenge = useMemo(
    () => createParentGateChallenge(`${progress.lastPracticeDate ?? 'start'}-${progress.starsEarned}`),
    [progress.lastPracticeDate, progress.starsEarned],
  );

  useEffect(() => {
    setProfileName(progress.profile?.displayName ?? 'Learner');
    setProfileAgeBand(progress.profile?.ageBand ?? '7-9');
  }, [progress.profile?.ageBand, progress.profile?.displayName]);

  if (!unlocked) {
    return (
      <Screen>
        <SectionPanel title={t('parentArea')} caption="Parent check" tone="plain">
          <Text style={styles.bodyText}>Solve to open settings: {challenge.question}</Text>
          <TextInput
            accessibilityLabel="Parent gate answer"
            value={answer}
            onChangeText={setAnswer}
            keyboardType="number-pad"
            style={styles.input}
          />
          <Pressable
            style={styles.primaryAction}
            onPress={() => {
              if (validateParentGateAnswer(answer, challenge)) {
                setUnlocked(true);
                setMessage('');
              } else {
                setMessage(t('tryAgain'));
              }
            }}
          >
            <Text style={styles.primaryActionText}>{t('unlockParentArea')}</Text>
          </Pressable>
          {message ? <Text style={styles.feedback}>{message}</Text> : null}
        </SectionPanel>
      </Screen>
    );
  }

  const setLanguage = (language: UiLanguage) => {
    void setSettings({ language });
  };

  const setReminderDay = (day: ReminderDay) => {
    void setSettings({ reminderDays: toggleReminderDay(progress.settings.reminderDays, day) });
  };

  const setReminderTime = (reminderTime: string) => {
    void setSettings({ reminderTime });
  };

  const setDailyGoalMinutes = (dailyGoalMinutes: number) => {
    void setProfile({ dailyGoalMinutes });
  };

  const saveChildProfile = () => {
    if (profileName.trim().length < 2) {
      return;
    }

    void setProfile({
      displayName: profileName,
      ageBand: profileAgeBand,
    });
    setMessage('Child profile updated.');
  };
  const canSaveProfile = profileName.trim().length >= 2;

  return (
    <Screen>
      <SectionPanel title={t('parentArea')} caption={t('quranDisclaimer')} tone="warm">
        <View style={styles.summaryGrid}>
          <SummaryTile label={t('lettersLearned')} value={summary.learnedLetterCount.toString()} />
          <SummaryTile label={t('gamesCompleted')} value={summary.gamesCompletedCount.toString()} />
          <SummaryTile label={t('stars')} value={summary.starsEarned.toString()} />
          <SummaryTile label="Daily paths" value={summary.dailySessionCount.toString()} />
          <SummaryTile label="Harakat practice" value={summary.harakahPracticeCount.toString()} />
          <SummaryTile label="Quran readiness" value={summary.quranReadinessSessionCount.toString()} />
          <SummaryTile label="Memorization" value={summary.memorizationSessionCount.toString()} />
          <SummaryTile label="Parent checks" value={summary.parentCheckCount.toString()} />
          <SummaryTile label="Speaking attempts" value={Object.values(progress.speakingPractice).reduce((sum, item) => sum + item.attempts, 0).toString()} />
        </View>
      </SectionPanel>

      <SectionPanel title="Parent report" caption="Plain-language summary for home or teacher check-ins." tone="plain">
        <Text style={styles.bodyText}>{parentReport.summaryLine}</Text>
        {parentReport.highlights.map((highlight) => (
          <View key={highlight} style={styles.reportBullet}>
            <Text style={styles.reportDot}>•</Text>
            <Text style={styles.bodyText}>{highlight}</Text>
          </View>
        ))}
        <View style={styles.curriculumCard}>
          <Text style={styles.curriculumLabel}>Next focus</Text>
          <Text style={styles.curriculumBody}>{parentReport.nextFocus}</Text>
          <Text style={styles.sourceNote}>{parentReport.parentAction}</Text>
        </View>
        <View style={styles.certificateCard}>
          <Text style={styles.curriculumLabel}>Certificate</Text>
          <Text style={styles.curriculumTitle}>{certificate.title}</Text>
          <Text style={styles.curriculumBody}>{certificate.reason}</Text>
          <Text style={styles.sourceNote}>
            {certificate.eligible ? 'Ready to celebrate respectfully with a parent.' : 'Keep practicing before printing.'}
          </Text>
        </View>
        <View style={styles.printableCard}>
          <Text style={styles.curriculumLabel}>Print-ready report</Text>
          <Text style={styles.curriculumTitle}>{printableReport.title}</Text>
          <Text style={styles.curriculumBody}>Generated {printableReport.generatedDate}</Text>
          <Text style={styles.curriculumBody}>
            {printableReport.certificateTitle}: {printableReport.certificateStatus}
          </Text>
          <Text style={styles.sourceNote}>{printableReport.footerNote}</Text>
          <Text style={styles.sourceNote}>No Quran text, recordings, or contact details are included.</Text>
        </View>
      </SectionPanel>

      <SectionPanel title="Teacher insights" caption="Rule-based signals for the next parent-supervised action." tone="cool">
        {learningInsights.slice(0, 3).map((insight) => (
          <View key={insight.id} style={styles.insightRow}>
            <Text style={[styles.insightSeverity, insight.severity === 'urgent' && styles.insightSeverityUrgent]}>
              {insight.severity}
            </Text>
            <View style={styles.insightCopy}>
              <Text style={styles.curriculumTitle}>{insight.title}</Text>
              <Text style={styles.curriculumBody}>{insight.detail}</Text>
              <Text style={styles.sourceNote}>{insight.action}</Text>
            </View>
          </View>
        ))}
      </SectionPanel>

      <SectionPanel title="Curriculum plan" caption={`Age ${curriculum.ageBand} with ${progress.profile?.placementLevel ?? 'seed'} placement`} tone="cool">
        <View style={styles.curriculumCard}>
          <Text style={styles.curriculumLabel}>Arabic stage</Text>
          <Text style={styles.curriculumTitle}>{curriculum.arabicStage.title}</Text>
          <Text style={styles.curriculumBody}>{curriculum.arabicStage.objective}</Text>
          <Text style={styles.curriculumMastery}>{curriculum.arabicStage.mastery}</Text>
        </View>
        <View style={styles.curriculumCard}>
          <Text style={styles.curriculumLabel}>Quran stage</Text>
          <Text style={styles.curriculumTitle}>{curriculum.quranStage.title}</Text>
          <Text style={styles.curriculumBody}>{curriculum.quranStage.objective}</Text>
          <Text style={styles.curriculumMastery}>{curriculum.quranStage.mastery}</Text>
        </View>
        <Text style={styles.sourceNote}>
          Weekly balance: {curriculum.weeklyBalance.arabicMinutes}m Arabic, {curriculum.weeklyBalance.quranMinutes}m Quran readiness, {curriculum.weeklyBalance.reviewMinutes}m review.
        </Text>
      </SectionPanel>

      <SectionPanel title="Revision queue" caption="Spaced review keeps weak sounds from fading." tone="plain">
        {revisionQueue.length === 0 ? (
          <Text style={styles.bodyText}>No due review right now. The next queue appears after practice is spaced over time.</Text>
        ) : (
          revisionQueue.slice(0, 4).map((item) => (
            <View key={item.targetId} style={styles.revisionRow}>
              <View style={styles.revisionCopy}>
                <Text style={styles.bodyText}>{item.title}</Text>
                <Text style={styles.sourceNote}>Due {item.dueDate}</Text>
              </View>
              <Text style={styles.revisionStrength}>S{item.strength}</Text>
            </View>
          ))
        )}
      </SectionPanel>

      <SectionPanel title="Quran revision" caption="Memorization practice is scheduled gently and parent-supervised." tone="warm">
        {surahRevisionQueue.length === 0 ? (
          <Text style={styles.bodyText}>No due Quran revision yet. Practiced surahs will appear here on their review date.</Text>
        ) : (
          surahRevisionQueue.slice(0, 4).map((item) => (
            <View key={item.surahNumber} style={styles.revisionRow}>
              <View style={styles.revisionCopy}>
                <Text style={styles.bodyText}>{item.title}</Text>
                <Text style={styles.sourceNote}>Due {item.dueDate}</Text>
              </View>
              <Text style={styles.revisionStrength}>S{item.strength}</Text>
            </View>
          ))
        )}
      </SectionPanel>

      <SectionPanel title="30 / 90 / year roadmap" caption="Concrete parent-visible progression." tone="cool">
        <Text style={styles.curriculumLabel}>Next 30 days</Text>
        {roadmap.thirtyDay.map((item) => (
          <View key={item.id} style={styles.roadmapRow}>
            <Text style={styles.roadmapLabel}>{item.label}</Text>
            <View style={styles.roadmapCopy}>
              <Text style={styles.bodyText}>{item.focus}</Text>
              <Text style={styles.sourceNote}>{item.parentRole}</Text>
            </View>
          </View>
        ))}
        <Text style={styles.curriculumLabel}>90-day milestones</Text>
        {roadmap.ninetyDay.map((item) => (
          <View key={item.id} style={styles.roadmapRow}>
            <Text style={styles.roadmapLabel}>{item.label}</Text>
            <View style={styles.roadmapCopy}>
              <Text style={styles.bodyText}>{item.focus}</Text>
              <Text style={styles.sourceNote}>{item.parentRole}</Text>
            </View>
          </View>
        ))}
      </SectionPanel>

      <SectionPanel title="Family settings" caption="Tune language, accessibility, reminders, and calm practice pacing." tone="plain">
        <View style={styles.settingGroup}>
          <Text style={styles.settingGroupLabel}>Child profile</Text>
          <TextInput
            accessibilityLabel="Child name"
            value={profileName}
            onChangeText={setProfileName}
            placeholder="Learner"
            placeholderTextColor={colors.placeholder}
            style={styles.input}
          />
          <Text style={styles.sourceNote}>Used for greetings and parent reports. Keep it short and familiar.</Text>
          <View style={styles.segmentedRow}>
            {ageBands.map((band) => (
              <Pressable
                accessibilityLabel={`Age range ${band}`}
                accessibilityRole="button"
                accessibilityState={{ selected: profileAgeBand === band }}
                key={band}
                style={[styles.segment, profileAgeBand === band && styles.segmentActive]}
                onPress={() => setProfileAgeBand(band)}
              >
                <Text style={[styles.segmentText, profileAgeBand === band && styles.segmentTextActive]}>{band}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSaveProfile }}
            disabled={!canSaveProfile}
            style={[styles.secondaryAction, !canSaveProfile && styles.disabledAction]}
            onPress={saveChildProfile}
          >
            <Text style={[styles.secondaryActionText, !canSaveProfile && styles.disabledActionText]}>
              Save child profile
            </Text>
          </Pressable>
        </View>

        <View style={styles.segmentedRow}>
          {(['en', 'ar', 'bilingual'] as UiLanguage[]).map((language) => (
            <Pressable
              key={language}
              style={[styles.segment, progress.settings.language === language && styles.segmentActive]}
              onPress={() => setLanguage(language)}
            >
              <Text style={[styles.segmentText, progress.settings.language === language && styles.segmentTextActive]}>
                {language === 'en' ? t('english') : language === 'ar' ? t('arabic') : t('bilingual')}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.settingGroup}>
          <Text style={styles.settingGroupLabel}>Daily goal</Text>
          <View style={styles.segmentedRow}>
            {dailyGoalOptions.map((option) => (
              <Pressable
                accessibilityLabel={`${option.label} daily practice goal`}
                accessibilityRole="button"
                accessibilityState={{ selected: option.selected }}
                key={option.minutes}
                style={[styles.segment, option.selected && styles.segmentActive]}
                onPress={() => setDailyGoalMinutes(option.minutes)}
              >
                <Text style={[styles.segmentText, option.selected && styles.segmentTextActive]}>{option.label}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.sourceNote}>The daily path stays short so practice feels steady, not pressured.</Text>
        </View>

        <SettingSwitch
          label={t('audio')}
          value={progress.settings.audioEnabled}
          onValueChange={(value) => setSettings({ audioEnabled: value })}
        />
        <SettingSwitch
          label={t('transliteration')}
          value={progress.settings.transliterationEnabled}
          onValueChange={(value) => setSettings({ transliterationEnabled: value })}
        />
        <SettingSwitch
          label={t('reduceSoundEffects')}
          value={progress.settings.reduceSoundEffects}
          onValueChange={(value) => setSettings({ reduceSoundEffects: value })}
        />
        <SettingSwitch
          label="Reading support"
          value={progress.settings.readingSupportEnabled}
          onValueChange={(value) => setSettings({ readingSupportEnabled: value })}
        />
        <Text style={styles.sourceNote}>
          Increases reading comfort defaults while keeping Arabic and Quran text spacing neutral.
        </Text>
        <SettingSwitch
          label={reminderPolicy.title}
          value={progress.settings.reminderEnabled}
          onValueChange={(value) => setSettings({ reminderEnabled: value })}
        />
        <Text style={styles.sourceNote}>{reminderPolicy.description}</Text>
        <View style={styles.settingGroup}>
          <Text style={styles.settingGroupLabel}>Reminder days</Text>
          <View style={styles.segmentedRow}>
            {reminderDayOptions.map((option) => (
              <Pressable
                accessibilityLabel={`${option.label} reminder`}
                accessibilityRole="button"
                accessibilityState={{ selected: option.selected }}
                key={option.day}
                style={[styles.segment, option.selected && styles.segmentActive]}
                onPress={() => setReminderDay(option.day)}
              >
                <Text style={[styles.segmentText, option.selected && styles.segmentTextActive]}>{option.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={styles.settingGroup}>
          <Text style={styles.settingGroupLabel}>Reminder time</Text>
          <View style={styles.segmentedRow}>
            {reminderTimeOptions.map((option) => (
              <Pressable
                accessibilityLabel={`Practice reminder at ${option.label}`}
                accessibilityRole="button"
                accessibilityState={{ selected: option.selected }}
                key={option.localTime}
                style={[styles.segment, option.selected && styles.segmentActive]}
                onPress={() => setReminderTime(option.localTime)}
              >
                <Text style={[styles.segmentText, option.selected && styles.segmentTextActive]}>{option.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <SettingSwitch
          label={analyticsConsent.label}
          value={progress.settings.analyticsEnabled}
          onValueChange={(value) => setSettings({ analyticsEnabled: value })}
        />
        <Text style={styles.sourceNote}>{analyticsConsent.description}</Text>
      </SectionPanel>

      <SectionPanel title={t('contentVerification')} caption={t('aboutSources')} tone="plain">
        <View style={styles.importGate}>
          <Text style={styles.curriculumLabel}>Production import gate</Text>
          <Text style={styles.curriculumBody}>
            Quran text, translations, and recitation stay blocked until these release checks are complete.
          </Text>
          {quranImportRequirements.map((requirement) => (
            <View key={requirement.id} style={styles.requirementRow}>
              <Text style={styles.requirementStatus}>{requirement.required ? 'Required' : 'Optional'}</Text>
              <View style={styles.requirementCopy}>
                <Text style={styles.bodyText}>{requirement.label}</Text>
                <Text style={styles.sourceNote}>{requirement.description}</Text>
              </View>
            </View>
          ))}
        </View>
        {placeholderSurahs.map((surah) => (
          <View key={surah.surahNumber} style={styles.verificationRow}>
            <View style={styles.verificationCopy}>
              <Text style={styles.bodyText}>{surah.surahNameEnglish}</Text>
              <Text style={styles.surahArabic}>{surah.surahNameArabic}</Text>
              <Text style={styles.sourceNote}>
                {createQuranReleaseChecklist(surah).blockers[0] ?? 'Ready for release.'}
              </Text>
            </View>
            <VerificationBadge verification={surah.verification} />
          </View>
        ))}
        <Text style={styles.sourceNote}>
          TODO: Add verified Mushaf source files, scholar/teacher review metadata, and certified
          recitation audio references before release.
        </Text>
      </SectionPanel>

      <Pressable
        style={styles.dangerAction}
        onPress={() => {
          void reset();
          setMessage(t('greatJob'));
        }}
      >
        <Text style={styles.dangerActionText}>{t('resetProgress')}</Text>
      </Pressable>
      {message ? <Text style={styles.feedback}>{message}</Text> : null}
    </Screen>
  );
};

const SummaryTile = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.summaryTile}>
    <Text style={styles.summaryValue}>{value}</Text>
    <Text style={styles.summaryLabel}>{label}</Text>
  </View>
);

const SettingSwitch = ({
  label,
  value,
  onValueChange,
}: {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) => (
  <View style={styles.switchRow}>
    <Text style={styles.switchLabel}>{label}</Text>
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: colors.borderStrong, true: colors.mint }}
      thumbColor={value ? colors.primary : colors.surface}
    />
  </View>
);

const styles = StyleSheet.create({
  input: {
    minHeight: 56,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: spacing.md,
    fontSize: 22,
    color: colors.text,
    backgroundColor: colors.surfaceSoft,
  },
  primaryAction: {
    minHeight: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  primaryActionText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '900',
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  summaryTile: {
    minWidth: 104,
    flexGrow: 1,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#E6D4A6',
    padding: spacing.md,
  },
  summaryValue: {
    color: colors.primaryDark,
    fontSize: 28,
    fontWeight: '900',
  },
  summaryLabel: {
    ...typography.caption,
    color: colors.muted,
  },
  bodyText: {
    ...typography.body,
    color: colors.text,
    fontWeight: '800',
  },
  reportBullet: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  reportDot: {
    color: colors.primary,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '900',
  },
  certificateCard: {
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: '#E6D4A6',
    padding: spacing.md,
    gap: spacing.xs,
  },
  printableCard: {
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
  },
  curriculumCard: {
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#C9DED6',
    padding: spacing.md,
    gap: spacing.xs,
  },
  curriculumLabel: {
    ...typography.caption,
    color: colors.primary,
  },
  curriculumTitle: {
    color: colors.text,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '900',
  },
  curriculumBody: {
    ...typography.body,
    color: colors.text,
  },
  curriculumMastery: {
    ...typography.caption,
    color: colors.muted,
  },
  revisionRow: {
    minHeight: 56,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  revisionCopy: {
    flex: 1,
  },
  revisionStrength: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '900',
  },
  insightRow: {
    minHeight: 72,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#C9DED6',
    padding: spacing.md,
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  insightSeverity: {
    minWidth: 74,
    color: colors.primary,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  insightSeverityUrgent: {
    color: colors.danger,
  },
  insightCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  roadmapRow: {
    minHeight: 68,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#C9DED6',
    padding: spacing.md,
    flexDirection: 'row',
    gap: spacing.md,
  },
  roadmapLabel: {
    width: 70,
    color: colors.primary,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '900',
  },
  roadmapCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  sourceNote: {
    ...typography.caption,
    color: colors.placeholder,
  },
  settingGroup: {
    gap: spacing.sm,
  },
  settingGroupLabel: {
    ...typography.caption,
    color: colors.primaryDark,
  },
  dangerAction: {
    minHeight: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  dangerActionText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '900',
  },
  secondaryAction: {
    minHeight: 48,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  secondaryActionText: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '900',
  },
  disabledAction: {
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceSoft,
  },
  disabledActionText: {
    color: colors.placeholder,
  },
  feedback: {
    color: colors.success,
    fontSize: 17,
    fontWeight: '900',
    textAlign: 'center',
  },
  segmentedRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  segment: {
    minHeight: 44,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  segmentText: {
    color: colors.text,
    fontWeight: '800',
  },
  segmentTextActive: {
    color: colors.white,
  },
  switchRow: {
    minHeight: 52,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  switchLabel: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '800',
    flex: 1,
  },
  verificationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  verificationCopy: {
    flex: 1,
  },
  importGate: {
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: '#E6D4A6',
    padding: spacing.md,
    gap: spacing.sm,
  },
  requirementRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  requirementStatus: {
    minWidth: 72,
    color: colors.primary,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '900',
  },
  requirementCopy: {
    flex: 1,
    gap: 2,
  },
  surahArabic: {
    color: colors.primaryDark,
    fontSize: 19,
    fontWeight: '900',
    writingDirection: 'rtl',
  },
});
