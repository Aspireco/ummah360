import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ReadableText as Text } from '@/components/ReadableText';
import { Screen } from '@/components/Screen';
import { SectionPanel } from '@/components/SectionPanel';
import type { RootStackParamList } from '@/navigation/types';
import { createGuidedDailySession, type DailySessionStep } from '@/services/dailySessionService';
import { useProgress } from '@/store/progressStore';
import { colors, radii, shadows, spacing, typography } from '@/theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'DailySession'>;

export const DailySessionScreen = ({ navigation }: Props) => {
  const { completeDailySession, progress } = useProgress();
  const [completedStepIds, setCompletedStepIds] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const session = createGuidedDailySession(progress, completedStepIds);

  const openStep = (step: DailySessionStep) => {
    if (step.destination.routeName === 'LetterLesson') {
      navigation.navigate('LetterLesson', step.destination.params);
      return;
    }

    if (step.destination.routeName === 'QuranReadiness') {
      navigation.navigate('QuranReadiness');
      return;
    }

    if (step.destination.routeName === 'QuranWords') {
      navigation.navigate('QuranWords');
      return;
    }

    if (step.destination.routeName === 'Surahs') {
      navigation.navigate('Surahs');
      return;
    }

    navigation.navigate('Progress');
  };

  const markStepComplete = (stepId: string) => {
    setCompletedStepIds((current) => Array.from(new Set([...current, stepId])));
  };

  const finishSession = async () => {
    if (!saved) {
      await completeDailySession();
      setSaved(true);
    }

    navigation.navigate('Home');
  };

  return (
    <Screen contentStyle={styles.screenContent}>
      <View style={styles.hero}>
        <View style={styles.heroMarker}>
          <Text style={styles.heroMarkerText}>{session.completedCount}/{session.steps.length}</Text>
        </View>
        <View style={styles.heroCopy}>
          <Text style={styles.heroTitle}>Today's garden path</Text>
          <Text style={styles.heroSubtitle}>
            {session.goalMinutes} calm minutes for Arabic sounds, Quran readiness, and review.
          </Text>
        </View>
      </View>

      <SectionPanel
        title={session.nextStep ? session.nextStep.title : session.completionTitle}
        caption={session.nextStep ? session.nextStep.subtitle : session.completionMessage}
        tone={session.isComplete ? 'warm' : 'cool'}
      >
        <View style={styles.pathList}>
          {session.steps.map((step, index) => (
            <View key={step.id} style={[styles.stepCard, step.status === 'current' && styles.stepCardCurrent]}>
              <View style={styles.stepRail}>
                <Text style={[styles.stepIndex, step.status === 'complete' && styles.stepIndexComplete]}>
                  {step.status === 'complete' ? 'OK' : index + 1}
                </Text>
                {index < session.steps.length - 1 ? <View style={styles.stepLine} /> : null}
              </View>
              <View style={styles.stepCopy}>
                <View style={styles.stepHeader}>
                  <Text style={styles.stepTitle}>{step.title}</Text>
                  <Text style={[styles.stepStatus, step.status === 'current' && styles.stepStatusCurrent]}>
                    {step.status === 'complete' ? 'Done' : step.status === 'current' ? 'Now' : 'Next'}
                  </Text>
                </View>
                <Text style={styles.stepSubtitle}>{step.subtitle}</Text>
                {step.respectNote ? <Text style={styles.respectNote}>{step.respectNote}</Text> : null}
                <View style={styles.stepActions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={step.actionLabel}
                    style={({ pressed }) => [styles.secondaryAction, pressed && styles.pressed]}
                    onPress={() => openStep(step)}
                  >
                    <Text style={styles.secondaryActionText}>{step.actionLabel}</Text>
                  </Pressable>
                  {step.status !== 'complete' ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Mark ${step.title} done`}
                      style={({ pressed }) => [styles.primaryAction, pressed && styles.pressed]}
                      onPress={() => markStepComplete(step.id)}
                    >
                      <Text style={styles.primaryActionText}>Mark done</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            </View>
          ))}
        </View>
      </SectionPanel>

      {session.isComplete ? (
        <SectionPanel title={session.completionTitle} caption={session.completionMessage} tone="warm">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Finish today's path"
            style={({ pressed }) => [styles.finishAction, pressed && styles.pressed]}
            onPress={() => {
              void finishSession();
            }}
          >
            <Text style={styles.finishActionText}>{saved ? 'Return home' : 'Finish today'}</Text>
          </Pressable>
        </SectionPanel>
      ) : null}
    </Screen>
  );
};

const styles = StyleSheet.create({
  screenContent: {
    paddingTop: spacing.lg,
  },
  hero: {
    minHeight: 132,
    borderRadius: radii.xl,
    backgroundColor: colors.inkPanel,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.raised,
  },
  heroMarker: {
    width: 74,
    height: 74,
    borderRadius: 28,
    backgroundColor: colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroMarkerText: {
    color: colors.primaryDark,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '900',
  },
  heroCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  heroTitle: {
    color: colors.white,
    fontSize: 27,
    lineHeight: 33,
    fontWeight: '900',
  },
  heroSubtitle: {
    color: '#D5E7DF',
    fontSize: 15,
    lineHeight: 22,
  },
  pathList: {
    gap: spacing.md,
  },
  stepCard: {
    minHeight: 126,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    flexDirection: 'row',
    gap: spacing.md,
  },
  stepCardCurrent: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceCool,
  },
  stepRail: {
    width: 36,
    alignItems: 'center',
  },
  stepIndex: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
    color: colors.white,
    fontSize: 15,
    lineHeight: 34,
    textAlign: 'center',
    fontWeight: '900',
  },
  stepIndexComplete: {
    backgroundColor: colors.secondary,
    color: colors.primaryDark,
  },
  stepLine: {
    flex: 1,
    width: 2,
    minHeight: 44,
    backgroundColor: colors.border,
    marginTop: spacing.xs,
  },
  stepCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  stepTitle: {
    flex: 1,
    color: colors.text,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '900',
  },
  stepStatus: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  stepStatusCurrent: {
    color: colors.primary,
  },
  stepSubtitle: {
    ...typography.body,
    color: colors.text,
  },
  respectNote: {
    ...typography.caption,
    color: colors.placeholder,
  },
  stepActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  primaryAction: {
    minHeight: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
  primaryActionText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '900',
  },
  secondaryAction: {
    minHeight: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: '#E6D4A6',
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
  secondaryActionText: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: '900',
  },
  finishAction: {
    minHeight: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  finishActionText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '900',
  },
  pressed: {
    opacity: 0.8,
  },
});
