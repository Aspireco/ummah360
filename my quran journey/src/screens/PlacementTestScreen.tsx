import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ReadableText as Text } from '@/components/ReadableText';
import { Screen } from '@/components/Screen';
import { SectionPanel } from '@/components/SectionPanel';
import { arabicLetters } from '@/data/arabicLetters';
import type { RootStackParamList } from '@/navigation/types';
import { scorePlacement, type PlacementAnswer } from '@/services/learningPlanService';
import { useProgress } from '@/store/progressStore';
import { colors, radii, spacing, typography } from '@/theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'PlacementTest'>;

interface PlacementQuestion {
  skillId: string;
  prompt: string;
  correctOption: string;
  options: Array<{ id: string; label: string; rtl?: boolean }>;
}

const questions: PlacementQuestion[] = [
  {
    skillId: 'letter-alif',
    prompt: 'Find Alif',
    correctOption: 'alif',
    options: [
      { id: 'alif', label: arabicLetters[0].arabic, rtl: true },
      { id: 'ba', label: arabicLetters[1].arabic, rtl: true },
      { id: 'ta', label: arabicLetters[2].arabic, rtl: true },
    ],
  },
  {
    skillId: 'letter-ba',
    prompt: 'Find Ba',
    correctOption: 'ba',
    options: [
      { id: 'ta', label: arabicLetters[2].arabic, rtl: true },
      { id: 'ba', label: arabicLetters[1].arabic, rtl: true },
      { id: 'jeem', label: arabicLetters[4].arabic, rtl: true },
    ],
  },
  {
    skillId: 'harakah-fatha',
    prompt: 'Which sound is fatha?',
    correctOption: 'short-a',
    options: [
      { id: 'short-a', label: 'short a' },
      { id: 'short-i', label: 'short i' },
      { id: 'short-u', label: 'short u' },
    ],
  },
  {
    skillId: 'blend-bab',
    prompt: 'Which word says bab?',
    correctOption: 'bab',
    options: [
      { id: 'bab', label: 'باب', rtl: true },
      { id: 'qalam', label: 'قلم', rtl: true },
      { id: 'najm', label: 'نجم', rtl: true },
    ],
  },
];

export const PlacementTestScreen = ({ navigation }: Props) => {
  const { completePlacement } = useProgress();
  const [answers, setAnswers] = useState<PlacementAnswer[]>([]);
  const currentQuestion = questions[answers.length];
  const result = useMemo(() => scorePlacement(answers), [answers]);

  const answerQuestion = (optionId: string) => {
    if (!currentQuestion) {
      return;
    }

    setAnswers((current) => [
      ...current,
      {
        skillId: currentQuestion.skillId,
        correct: optionId === currentQuestion.correctOption,
      },
    ]);
  };

  const finishPlacement = async () => {
    await completePlacement(result);
    navigation.replace('Home');
  };

  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.kicker}>Quick placement</Text>
        <Text style={styles.title}>Let's find the right starting point.</Text>
        <Text style={styles.body}>A few taps help the garden choose better daily lessons.</Text>
      </View>

      {currentQuestion ? (
        <SectionPanel
          title={`Question ${answers.length + 1} of ${questions.length}`}
          caption={currentQuestion.prompt}
          tone="cool"
        >
          <View style={styles.optionGrid}>
            {currentQuestion.options.map((option) => (
              <Pressable
                key={option.id}
                accessibilityRole="button"
                accessibilityLabel={option.label}
                style={({ pressed }) => [styles.option, pressed && styles.pressed]}
                onPress={() => answerQuestion(option.id)}
              >
                <Text style={[styles.optionText, option.rtl && styles.optionTextRtl]}>{option.label}</Text>
              </Pressable>
            ))}
          </View>
        </SectionPanel>
      ) : (
        <SectionPanel title="Starting level" caption="This can adapt as your child practices." tone="warm">
          <View style={styles.resultBox}>
            <Text style={styles.resultLevel}>{result.level}</Text>
            <Text style={styles.resultText}>Recommended start: {result.recommendedStart.replace('-', ' ')}</Text>
          </View>
          <Pressable style={styles.primaryAction} onPress={() => void finishPlacement()}>
            <Text style={styles.primaryActionText}>Open my garden</Text>
          </Pressable>
        </SectionPanel>
      )}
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
  optionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  option: {
    flexGrow: 1,
    minWidth: 94,
    minHeight: 72,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.99 }],
  },
  optionText: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
  },
  optionTextRtl: {
    color: colors.primaryDark,
    fontSize: 34,
    lineHeight: 44,
    writingDirection: 'rtl',
  },
  resultBox: {
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: '#E6D4A6',
    padding: spacing.lg,
    gap: spacing.xs,
  },
  resultLevel: {
    color: colors.primaryDark,
    fontSize: 28,
    fontWeight: '900',
    textTransform: 'capitalize',
  },
  resultText: {
    ...typography.body,
    color: colors.text,
    fontWeight: '800',
  },
  primaryAction: {
    minHeight: 54,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  primaryActionText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '900',
  },
});
