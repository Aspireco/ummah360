import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ReadableText as Text } from '@/components/ReadableText';
import { Screen } from '@/components/Screen';
import { SectionPanel } from '@/components/SectionPanel';
import type { RootStackParamList } from '@/navigation/types';
import {
  createQuranReadinessSession,
  evaluateQuranReadinessPracticeAttempt,
  type QuranReadinessStepId,
} from '@/services/quranReadinessService';
import { useProgress } from '@/store/progressStore';
import { colors, radii, shadows, spacing, typography } from '@/theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'QuranReadiness'>;

const practiceChecks: Array<{
  id: QuranReadinessStepId;
  stateKey: 'adab' | 'listened' | 'repeated' | 'parentChecked';
  label: string;
}> = [
  { id: 'adab', stateKey: 'adab', label: 'Adab ready' },
  { id: 'listen', stateKey: 'listened', label: 'Listened calmly' },
  { id: 'repeat', stateKey: 'repeated', label: 'Repeated gently' },
  { id: 'parent-check', stateKey: 'parentChecked', label: 'Parent checked' },
];

export const QuranReadinessScreen = ({ navigation }: Props) => {
  const { progress, recordQuranReadiness } = useProgress();
  const session = createQuranReadinessSession(progress);
  const [checks, setChecks] = useState({
    adab: false,
    listened: false,
    repeated: false,
    parentChecked: false,
  });
  const [saved, setSaved] = useState(false);
  const practiceReadiness = evaluateQuranReadinessPracticeAttempt({
    adabReady: checks.adab,
    listened: checks.listened,
    repeated: checks.repeated,
    parentChecked: checks.parentChecked,
  });
  const readyToSave = practiceReadiness.canSave;

  const toggleCheck = (stateKey: keyof typeof checks) => {
    setChecks((current) => ({ ...current, [stateKey]: !current[stateKey] }));
    setSaved(false);
  };

  const savePractice = async () => {
    if (!readyToSave || saved) {
      return;
    }

    await recordQuranReadiness({
      adabReady: checks.adab,
      listened: checks.listened,
      repeated: checks.repeated,
      parentChecked: checks.parentChecked,
    });
    setSaved(true);
  };

  return (
    <Screen contentStyle={styles.screenContent}>
      <View style={styles.hero}>
        <View style={styles.heroBadge}>
          <Text style={styles.heroBadgeText}>Q</Text>
        </View>
        <View style={styles.heroCopy}>
          <Text style={styles.heroTitle}>Quran readiness</Text>
          <Text style={styles.heroSubtitle}>
            Practice adab, careful listening, and parent-supervised repeating before surah work.
          </Text>
        </View>
      </View>

      <SectionPanel title="Respectful practice" caption={session.safetyNote} tone="warm">
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{session.previousSessions}</Text>
            <Text style={styles.statLabel}>readiness sessions</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{session.parentChecks}</Text>
            <Text style={styles.statLabel}>parent checks</Text>
          </View>
        </View>
        <Text style={styles.safetyText}>
          No Quran text appears here. Recitation accuracy is always confirmed by a qualified teacher.
        </Text>
      </SectionPanel>

      <SectionPanel title="Today&apos;s steps" caption="Complete each step with a parent nearby." tone="cool">
        <View style={styles.stepList}>
          {session.steps.map((step, index) => {
            const check = practiceChecks.find((item) => item.id === step.id);
            const checked = check ? checks[check.stateKey] : false;

            return (
              <View key={step.id} style={[styles.stepCard, checked && styles.stepCardChecked]}>
                <View style={styles.stepMarker}>
                  <Text style={styles.stepMarkerText}>{checked ? 'OK' : index + 1}</Text>
                </View>
                <View style={styles.stepCopy}>
                  <Text style={styles.stepTitle}>{step.title}</Text>
                  <Text style={styles.stepGuidance}>{step.guidance}</Text>
                  {check ? (
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked }}
                      accessibilityLabel={check.label}
                      style={({ pressed }) => [
                        styles.checkAction,
                        checked && styles.checkActionChecked,
                        pressed && styles.pressed,
                      ]}
                      onPress={() => toggleCheck(check.stateKey)}
                    >
                      <Text style={[styles.checkActionText, checked && styles.checkActionTextChecked]}>
                        {checked ? 'Checked' : check.label}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      </SectionPanel>

      <SectionPanel
        title={saved ? 'Practice saved' : 'Parent confirmation'}
        caption={saved ? 'This counts as Quran readiness, not memorization mastery.' : 'A parent confirms the session was calm and supervised.'}
        tone={saved ? 'warm' : 'plain'}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={saved ? 'Go to short surahs' : 'Save Quran readiness practice'}
          disabled={!readyToSave}
          style={({ pressed }) => [
            styles.primaryAction,
            !readyToSave && styles.primaryActionDisabled,
            pressed && readyToSave && styles.pressed,
          ]}
          onPress={() => {
            if (saved) {
              navigation.navigate('Surahs');
              return;
            }

            void savePractice();
          }}
        >
          <Text style={styles.primaryActionText}>{saved ? 'Continue to surah list' : 'Save readiness practice'}</Text>
        </Pressable>
        {!readyToSave ? (
          <Text style={styles.helperText}>{practiceReadiness.message}</Text>
        ) : null}
      </SectionPanel>
    </Screen>
  );
};

const styles = StyleSheet.create({
  screenContent: {
    paddingTop: spacing.lg,
  },
  hero: {
    minHeight: 148,
    borderRadius: radii.xl,
    backgroundColor: colors.inkPanel,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.raised,
  },
  heroBadge: {
    width: 78,
    height: 78,
    borderRadius: 28,
    backgroundColor: colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBadgeText: {
    color: colors.primaryDark,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '900',
  },
  heroCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  heroTitle: {
    color: colors.white,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
  },
  heroSubtitle: {
    color: '#D5E7DF',
    fontSize: 15,
    lineHeight: 22,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statCard: {
    flex: 1,
    minHeight: 82,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#E6D4A6',
    padding: spacing.md,
    justifyContent: 'center',
    gap: spacing.xs,
  },
  statValue: {
    color: colors.primaryDark,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '900',
  },
  statLabel: {
    ...typography.caption,
    color: colors.muted,
  },
  safetyText: {
    ...typography.body,
    color: colors.text,
    fontWeight: '800',
  },
  stepList: {
    gap: spacing.sm,
  },
  stepCard: {
    minHeight: 118,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#C9DED6',
    padding: spacing.md,
    flexDirection: 'row',
    gap: spacing.md,
  },
  stepCardChecked: {
    borderColor: colors.secondary,
    backgroundColor: colors.surfaceSoft,
  },
  stepMarker: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepMarkerText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '900',
  },
  stepCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  stepTitle: {
    color: colors.text,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '900',
  },
  stepGuidance: {
    ...typography.body,
    color: colors.text,
  },
  checkAction: {
    minHeight: 44,
    alignSelf: 'flex-start',
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceCool,
    borderWidth: 1,
    borderColor: '#C9DED6',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    marginTop: spacing.xs,
  },
  checkActionChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkActionText: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: '900',
  },
  checkActionTextChecked: {
    color: colors.white,
  },
  primaryAction: {
    minHeight: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  primaryActionDisabled: {
    backgroundColor: colors.placeholder,
    opacity: 0.72,
  },
  primaryActionText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '900',
  },
  helperText: {
    ...typography.caption,
    color: colors.muted,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.82,
  },
});
