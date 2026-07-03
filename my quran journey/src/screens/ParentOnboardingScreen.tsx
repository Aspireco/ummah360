import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ReadableText as Text } from '@/components/ReadableText';
import { Screen } from '@/components/Screen';
import { SectionPanel } from '@/components/SectionPanel';
import type { RootStackParamList } from '@/navigation/types';
import { useProgress } from '@/store/progressStore';
import { colors, radii, spacing, typography } from '@/theme/theme';
import type { AgeBand } from '@/types/progress';

type Props = NativeStackScreenProps<RootStackParamList, 'ParentOnboarding'>;

const ageBands: AgeBand[] = ['4-6', '7-9', '10-12'];
const goalOptions = [5, 7, 10, 15];

export const ParentOnboardingScreen = ({ navigation }: Props) => {
  const { progress, setProfile, completeParentOnboarding } = useProgress();
  const [displayName, setDisplayName] = useState(progress.profile?.displayName ?? '');
  const [ageBand, setAgeBand] = useState<AgeBand>(progress.profile?.ageBand ?? '7-9');
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(progress.profile?.dailyGoalMinutes ?? 7);
  const [message, setMessage] = useState('');

  const continueToChildSetup = async () => {
    if (displayName.trim().length < 2) {
      setMessage('Enter a short name so the app can greet your child.');
      return;
    }

    await setProfile({
      displayName,
      ageBand,
      dailyGoalMinutes,
    });
    await completeParentOnboarding();
    navigation.replace('ChildOnboarding');
  };

  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.kicker}>Quran Garden</Text>
        <Text style={styles.title}>Set a gentle path before learning starts.</Text>
        <Text style={styles.body}>
          Quran text and recitation stay locked until verified sources, licensed audio, and qualified review are attached.
        </Text>
      </View>

      <SectionPanel title="Child profile" caption="Stored locally for this MVP. No login required." tone="plain">
        <Text style={styles.label}>Child name</Text>
        <TextInput
          accessibilityLabel="Child name"
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Amina"
          placeholderTextColor={colors.placeholder}
          style={styles.input}
        />

        <Text style={styles.label}>Age range</Text>
        <View style={styles.optionRow}>
          {ageBands.map((band) => (
            <Pressable
              key={band}
              accessibilityRole="button"
              style={[styles.segment, ageBand === band && styles.segmentActive]}
              onPress={() => setAgeBand(band)}
            >
              <Text style={[styles.segmentText, ageBand === band && styles.segmentTextActive]}>{band}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Daily goal</Text>
        <View style={styles.optionRow}>
          {goalOptions.map((goal) => (
            <Pressable
              key={goal}
              accessibilityRole="button"
              style={[styles.segment, dailyGoalMinutes === goal && styles.segmentActive]}
              onPress={() => setDailyGoalMinutes(goal)}
            >
              <Text style={[styles.segmentText, dailyGoalMinutes === goal && styles.segmentTextActive]}>
                {goal} min
              </Text>
            </Pressable>
          ))}
        </View>
      </SectionPanel>

      <SectionPanel title="Parent trust promise" caption="This is built for children and reviewed learning." tone="warm">
        <Text style={styles.promise}>No ads. No child-facing purchases. No leaderboards for Quran. No AI-generated Quran text or recitation.</Text>
      </SectionPanel>

      {message ? <Text style={styles.feedback}>{message}</Text> : null}

      <Pressable style={styles.primaryAction} onPress={() => void continueToChildSetup()}>
        <Text style={styles.primaryActionText}>Continue</Text>
      </Pressable>
    </Screen>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing.lg,
  },
  hero: {
    borderRadius: radii.xl,
    backgroundColor: colors.inkPanel,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  kicker: {
    ...typography.caption,
    color: colors.secondary,
  },
  title: {
    color: colors.white,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '900',
  },
  body: {
    color: '#D5E7DF',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
  },
  label: {
    ...typography.caption,
    color: colors.muted,
  },
  input: {
    minHeight: 56,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceSoft,
    color: colors.text,
    paddingHorizontal: spacing.md,
    fontSize: 18,
    fontWeight: '800',
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  segment: {
    minHeight: 46,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
  segmentActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  segmentText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  segmentTextActive: {
    color: colors.white,
  },
  promise: {
    ...typography.body,
    color: colors.text,
    fontWeight: '800',
  },
  feedback: {
    color: colors.danger,
    fontSize: 15,
    fontWeight: '900',
    textAlign: 'center',
  },
  primaryAction: {
    minHeight: 56,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryActionText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '900',
  },
});
