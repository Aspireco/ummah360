import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, Vibration } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ReadableText as Text } from '@/components/ReadableText';
import { AudioButton } from '@/components/AudioButton';
import { Screen } from '@/components/Screen';
import { SectionPanel } from '@/components/SectionPanel';
import { getLetterById } from '@/data/arabicLetters';
import type { RootStackParamList } from '@/navigation/types';
import { playFeedbackAudio } from '@/services/audioService';
import {
  createSpeakingPrompt,
  evaluateSpeakingAttempt,
  type SpeakingSelfRating,
} from '@/services/speakingPracticeService';
import { useProgress } from '@/store/progressStore';
import { colors, radii, spacing, typography } from '@/theme/theme';
import { canPlayFeedbackAudio, shouldUseSensoryFeedback } from '@/utils/accessibility';

type Props = NativeStackScreenProps<RootStackParamList, 'SpeakingPractice'>;

export const SpeakingPracticeScreen = ({ route }: Props) => {
  const { progress, recordSpeaking } = useProgress();
  const [listenedCount, setListenedCount] = useState(0);
  const [repeatedCount, setRepeatedCount] = useState(0);
  const [selfRating, setSelfRating] = useState<SpeakingSelfRating>('okay');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const targetLetter = route.params.targetType === 'letter' ? getLetterById(route.params.targetId) : undefined;
  const prompt = useMemo(
    () =>
      createSpeakingPrompt({
        targetType: route.params.targetType,
        targetId: route.params.targetId,
        displayText: targetLetter?.arabic ?? route.params.targetId,
        audioKey: targetLetter?.audioKey,
      }),
    [route.params.targetId, route.params.targetType, targetLetter],
  );
  const currentFeedback = useMemo(
    () =>
      evaluateSpeakingAttempt({
        targetType: prompt.targetType,
        targetId: prompt.targetId,
        listenedCount,
        repeatedCount,
        selfRating,
      }),
    [listenedCount, prompt.targetId, prompt.targetType, repeatedCount, selfRating],
  );
  const canUseSensoryFeedback = shouldUseSensoryFeedback(progress.settings);

  const submitAttempt = async () => {
    if (!currentFeedback.canCountForPractice) {
      setFeedbackMessage(currentFeedback.message);

      if (canPlayFeedbackAudio('keepPracticing', progress.settings)) {
        void playFeedbackAudio('keepPracticing');
      }

      return;
    }

    await recordSpeaking({
      targetType: prompt.targetType,
      targetId: prompt.targetId,
      feedback: currentFeedback,
    });
    setFeedbackMessage(currentFeedback.message);

    if (canPlayFeedbackAudio('beautifulEffort', progress.settings)) {
      void playFeedbackAudio('beautifulEffort');
    }
  };

  return (
    <Screen>
      <View style={styles.hero}>
        <Text style={styles.kicker}>{prompt.safetyLabel}</Text>
        <Text style={[styles.targetText, route.params.targetType === 'letter' && styles.targetTextArabic]}>
          {prompt.displayText}
        </Text>
        <Text style={styles.instruction}>{prompt.instruction}</Text>
      </View>

      <SectionPanel title="1. Listen" caption="Hear the model sound before repeating." tone="cool">
        {prompt.audioKey ? (
          <AudioButton
            label="Play sound"
            audioKey={prompt.audioKey}
            kind="letter"
            onPlayed={() => {
              setFeedbackMessage('');
              setListenedCount((count) => count + 1);
            }}
          />
        ) : (
          <Text style={styles.bodyText}>Certified Quran audio is not loaded in this MVP. Practice only with a parent or teacher.</Text>
        )}
        <Text style={styles.sourceNote}>Listened {listenedCount} time{listenedCount === 1 ? '' : 's'}</Text>
      </SectionPanel>

      <SectionPanel title="2. Repeat" caption="This records practice intent, not AI certification." tone="warm">
        <Pressable
          accessibilityRole="button"
          style={styles.repeatAction}
          onPress={() => {
            if (canUseSensoryFeedback) {
              Vibration.vibrate(10);
            }
            setFeedbackMessage('');
            setRepeatedCount((count) => count + 1);
          }}
        >
          <Text style={styles.repeatActionText}>I repeated it</Text>
        </Pressable>
        <Text style={styles.sourceNote}>Repeated {repeatedCount} time{repeatedCount === 1 ? '' : 's'}</Text>
      </SectionPanel>

      <SectionPanel title="3. How did it feel?" caption="No shame. This helps choose review." tone="plain">
        <View style={styles.ratingRow}>
          {(['hard', 'okay', 'easy'] as SpeakingSelfRating[]).map((rating) => (
            <Pressable
              key={rating}
              accessibilityRole="button"
              style={[styles.ratingButton, selfRating === rating && styles.ratingButtonActive]}
              onPress={() => {
                setFeedbackMessage('');
                setSelfRating(rating);
              }}
            >
              <Text style={[styles.ratingText, selfRating === rating && styles.ratingTextActive]}>{rating}</Text>
            </Pressable>
          ))}
        </View>
      </SectionPanel>

      <Pressable
        accessibilityState={{ disabled: !currentFeedback.canCountForPractice }}
        disabled={!currentFeedback.canCountForPractice}
        style={[
          styles.primaryAction,
          !currentFeedback.canCountForPractice && styles.primaryActionDisabled,
        ]}
        onPress={() => void submitAttempt()}
      >
        <Text style={styles.primaryActionText}>Save practice</Text>
      </Pressable>

      {!currentFeedback.canCountForPractice ? (
        <Text style={styles.sourceNote}>{currentFeedback.message}</Text>
      ) : null}

      {feedbackMessage ? <Text style={styles.feedback}>{feedbackMessage}</Text> : null}
    </Screen>
  );
};

const styles = StyleSheet.create({
  hero: {
    borderRadius: radii.xl,
    backgroundColor: colors.inkPanel,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  kicker: {
    ...typography.caption,
    color: colors.secondary,
  },
  targetText: {
    color: colors.white,
    fontSize: 46,
    lineHeight: 58,
    fontWeight: '900',
    textAlign: 'center',
  },
  targetTextArabic: {
    fontSize: 96,
    lineHeight: 118,
    writingDirection: 'rtl',
  },
  instruction: {
    color: '#D5E7DF',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  bodyText: {
    ...typography.body,
    color: colors.text,
    fontWeight: '800',
  },
  sourceNote: {
    ...typography.caption,
    color: colors.placeholder,
  },
  repeatAction: {
    minHeight: 54,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  repeatActionText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '900',
  },
  ratingRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  ratingButton: {
    minHeight: 46,
    flexGrow: 1,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  ratingButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  ratingText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
    textTransform: 'capitalize',
  },
  ratingTextActive: {
    color: colors.white,
  },
  primaryAction: {
    minHeight: 56,
    borderRadius: radii.pill,
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionDisabled: {
    backgroundColor: colors.borderStrong,
  },
  primaryActionText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '900',
  },
  feedback: {
    color: colors.success,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '900',
    textAlign: 'center',
    backgroundColor: '#EAF6EE',
    borderRadius: radii.lg,
    padding: spacing.md,
  },
});
