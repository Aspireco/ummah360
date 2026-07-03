import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ReadableText as Text } from '@/components/ReadableText';
import { Screen } from '@/components/Screen';
import { SectionPanel } from '@/components/SectionPanel';
import { VerificationBadge } from '@/components/VerificationBadge';
import { getSurahByNumber } from '@/data/surahs.placeholder';
import { translate } from '@/i18n';
import type { RootStackParamList } from '@/navigation/types';
import { canDisplayAyahAsFinal, getQuranSafetyMessage } from '@/services/contentVerificationService';
import { createMemorizationSession, evaluateMemorizationPracticeAttempt } from '@/services/memorizationService';
import { useProgress } from '@/store/progressStore';
import { colors, radii, spacing, typography } from '@/theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'SurahDetail'>;

export const SurahDetailScreen = ({ route }: Props) => {
  const { progress, recordMemorization } = useProgress();
  const [listenedCount, setListenedCount] = useState(0);
  const [repeatedCount, setRepeatedCount] = useState(0);
  const [parentChecked, setParentChecked] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');
  const t = (key: Parameters<typeof translate>[0]) => translate(key, progress.settings.language);
  const surah = getSurahByNumber(route.params.surahNumber);
  const memorizationSession = useMemo(
    () => (surah ? createMemorizationSession(surah, progress) : undefined),
    [progress, surah],
  );
  const practiceReadiness = evaluateMemorizationPracticeAttempt({
    listenedCount,
    repeatedCount,
    parentChecked,
  });

  if (!surah) {
    return (
      <Screen>
        <Text style={styles.title}>{t('emptyState')}</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <SectionPanel
        title={surah.surahNameEnglish}
        caption={surah.surahNameArabic}
        tone="warm"
        trailing={<VerificationBadge verification={surah.verification} />}
      >
        <Text style={styles.bodyText}>{getQuranSafetyMessage(surah)}</Text>
      </SectionPanel>

      <SectionPanel title={t('memorizationProgress')} caption={memorizationSession?.safetyNote ?? t('surahParentNote')} tone="plain">
        <View style={styles.practiceMetrics}>
          <MetricTile label="Sessions" value={(memorizationSession?.previousSessions ?? 0).toString()} />
          <MetricTile label="Parent checks" value={(memorizationSession?.parentChecks ?? 0).toString()} />
          <MetricTile label="Teacher review" value={memorizationSession?.masteryRequiresTeacher ? 'Yes' : 'No'} />
        </View>

        {memorizationSession?.steps.map((step) => (
          <View key={step.id} style={styles.memorizationStep}>
            <Text style={styles.stepTitle}>{step.title}</Text>
            <Text style={styles.bodyText}>{step.guidance}</Text>
          </View>
        ))}

        <View style={styles.practiceControls}>
          <CounterControl
            label="Listened"
            value={listenedCount}
            onPress={() => {
              setSavedMessage('');
              setListenedCount((current) => current + 1);
            }}
          />
          <CounterControl
            label="Repeated"
            value={repeatedCount}
            onPress={() => {
              setSavedMessage('');
              setRepeatedCount((current) => current + 1);
            }}
          />
        </View>

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: parentChecked }}
          style={[styles.parentCheck, parentChecked && styles.parentCheckActive]}
          onPress={() => {
            setSavedMessage('');
            setParentChecked((current) => !current);
          }}
        >
          <Text style={[styles.parentCheckText, parentChecked && styles.parentCheckTextActive]}>
            Parent listened today
          </Text>
        </Pressable>

        <Text style={[styles.requirementMessage, practiceReadiness.canSave && styles.requirementMessageReady]}>
          {practiceReadiness.message}
        </Text>

        <Pressable
          accessibilityState={{ disabled: !practiceReadiness.canSave }}
          disabled={!practiceReadiness.canSave}
          style={({ pressed }) => [
            styles.primaryAction,
            !practiceReadiness.canSave && styles.primaryActionDisabled,
            pressed && practiceReadiness.canSave && styles.pressed,
          ]}
          onPress={() => {
            void recordMemorization({
              surahNumber: surah.surahNumber,
              listenedCount,
              repeatedCount,
              parentChecked,
            });
            setListenedCount(0);
            setRepeatedCount(0);
            setParentChecked(false);
            setSavedMessage('Practice saved. Teacher review is still required for mastery.');
          }}
        >
          <Text style={styles.primaryActionText}>Save supervised practice</Text>
        </Pressable>
        {savedMessage ? <Text style={styles.savedMessage}>{savedMessage}</Text> : null}
      </SectionPanel>

      <SectionPanel title="Teacher review" caption="The app tracks practice, not Quran mastery certification." tone="warm">
        <View style={styles.teacherBox}>
          <Text style={styles.stepTitle}>Before marking this memorized</Text>
          <Text style={styles.bodyText}>
            Ask a qualified Quran teacher to listen for accuracy, tajweed foundations, and calm recitation adab.
          </Text>
        </View>
      </SectionPanel>

      <SectionPanel title="Ayah-by-ayah" caption={t('surahPlaceholder')} tone="plain">
        {surah.ayahs.length === 0 ? (
          <View style={styles.placeholderBox}>
            <Text style={styles.placeholderText}>{t('surahPlaceholder')}</Text>
            <Text style={styles.bodyText}>{t('quranDisclaimer')}</Text>
          </View>
        ) : (
          surah.ayahs.map((ayah) => (
            <View key={ayah.ayahNumber} style={styles.ayahCard}>
              {canDisplayAyahAsFinal(ayah) ? (
                <>
                  <Text style={styles.ayahArabic}>{ayah.arabicText}</Text>
                  <Text style={styles.bodyText}>{ayah.translation}</Text>
                </>
              ) : (
                <Text style={styles.placeholderText}>
                  Ayah {ayah.ayahNumber} is not verified for display.
                </Text>
              )}
            </View>
          ))
        )}
      </SectionPanel>
    </Screen>
  );
};

const MetricTile = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.practiceCount}>
    <Text style={styles.practiceValue}>{value}</Text>
    <Text style={styles.practiceLabel}>{label}</Text>
  </View>
);

const CounterControl = ({
  label,
  value,
  onPress,
}: {
  label: string;
  value: number;
  onPress: () => void;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={`Add ${label}`}
    style={({ pressed }) => [styles.counterControl, pressed && styles.pressed]}
    onPress={onPress}
  >
    <Text style={styles.counterValue}>{value}</Text>
    <Text style={styles.counterLabel}>{label}</Text>
  </Pressable>
);

const styles = StyleSheet.create({
  title: {
    ...typography.title,
    color: colors.primaryDark,
  },
  bodyText: {
    ...typography.body,
    color: colors.text,
  },
  practiceMetrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  practiceCount: {
    minWidth: 100,
    minHeight: 70,
    flexGrow: 1,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceCool,
    alignItems: 'center',
    justifyContent: 'center',
  },
  practiceValue: {
    color: colors.primaryDark,
    fontSize: 28,
    fontWeight: '900',
  },
  practiceLabel: {
    ...typography.caption,
    color: colors.muted,
    textAlign: 'center',
  },
  memorizationStep: {
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
  },
  stepTitle: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '900',
  },
  practiceControls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  counterControl: {
    minHeight: 76,
    minWidth: 130,
    flexGrow: 1,
    borderRadius: radii.lg,
    backgroundColor: colors.inkPanel,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  counterValue: {
    color: colors.secondary,
    fontSize: 29,
    lineHeight: 35,
    fontWeight: '900',
  },
  counterLabel: {
    ...typography.caption,
    color: '#D9ECE5',
  },
  parentCheck: {
    minHeight: 50,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: '#E6D4A6',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  parentCheckActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  parentCheckText: {
    color: colors.primaryDark,
    fontSize: 15,
    fontWeight: '900',
  },
  parentCheckTextActive: {
    color: colors.white,
  },
  primaryAction: {
    minHeight: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  primaryActionDisabled: {
    backgroundColor: colors.borderStrong,
  },
  primaryActionText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '900',
    textAlign: 'center',
  },
  requirementMessage: {
    ...typography.caption,
    color: colors.placeholder,
    textAlign: 'center',
  },
  requirementMessageReady: {
    color: colors.success,
  },
  savedMessage: {
    color: colors.success,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '900',
    textAlign: 'center',
  },
  teacherBox: {
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: '#E6D4A6',
    padding: spacing.md,
    gap: spacing.xs,
  },
  pressed: {
    opacity: 0.8,
  },
  placeholderBox: {
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  placeholderText: {
    color: colors.placeholder,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '800',
  },
  ayahCard: {
    backgroundColor: colors.background,
    borderRadius: radii.lg,
    padding: spacing.md,
  },
  ayahArabic: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 42,
    writingDirection: 'rtl',
    textAlign: 'right',
  },
});
