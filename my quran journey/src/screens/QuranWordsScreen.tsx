import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AudioButton } from '@/components/AudioButton';
import { ReadableText as Text } from '@/components/ReadableText';
import { Screen } from '@/components/Screen';
import { SectionPanel } from '@/components/SectionPanel';
import { arabicLetters, getLetterById, harakat } from '@/data/arabicLetters';
import { translate } from '@/i18n';
import type { RootStackParamList } from '@/navigation/types';
import { playFeedbackAudio } from '@/services/audioService';
import { createPracticeWordPlan } from '@/services/practiceWordService';
import { useProgress } from '@/store/progressStore';
import { colors, radii, spacing, typography } from '@/theme/theme';
import { canPlayFeedbackAudio } from '@/utils/accessibility';
import { checkHarakahAnswer, checkLetterAnswer } from '@/utils/gameLogic';
import { shuffle } from '@/utils/randomize';

type Props = NativeStackScreenProps<RootStackParamList, 'QuranWords'>;

export const QuranWordsScreen = ({ navigation }: Props) => {
  const { progress, practiceLetter } = useProgress();
  const [feedback, setFeedback] = useState('');
  const t = (key: Parameters<typeof translate>[0]) => translate(key, progress.settings.language);
  const plan = createPracticeWordPlan(progress);
  const word = plan.currentWord;
  const targetLetter = plan.missingLetters[0] ?? getLetterById(word.targetLetterIds[0]) ?? arabicLetters[0];
  const targetHarakah = harakat[0];
  const harakahOptions = useMemo(() => shuffle(harakat.slice(0, 4)), []);

  const answerLetter = async (letterId: string) => {
    const result = checkLetterAnswer(letterId, targetLetter.id);
    setFeedback(t(result.feedbackKey));
    if (canPlayFeedbackAudio(result.feedbackKey, progress.settings)) {
      void playFeedbackAudio(result.feedbackKey);
    }

    if (result.correct) {
      await practiceLetter(targetLetter.id);
    }
  };

  const answerHarakah = (harakahId: string) => {
    const result = checkHarakahAnswer(harakahId, targetHarakah.id);
    setFeedback(t(result.feedbackKey));
    if (canPlayFeedbackAudio(result.feedbackKey, progress.settings)) {
      void playFeedbackAudio(result.feedbackKey);
    }
  };

  return (
    <Screen>
      <SectionPanel title={t('practiceWords')} caption={plan.safeLabel} tone="warm">
        <View style={styles.wordHero}>
          <Text style={styles.wordHeroText}>{word.arabic}</Text>
          <Text style={styles.wordHeroLabel}>
            {plan.currentReadable ? `${word.meaning} - ready word` : `${word.meaning} - learn letters first`}
          </Text>
        </View>
      </SectionPanel>

      {!plan.currentReadable ? (
        <SectionPanel title="Unlock this word" caption="Learn these letters before reading the full word." tone="cool">
          <View style={styles.missingGrid}>
            {plan.missingLetters.map((letter) => (
              <Pressable
                key={letter.id}
                accessibilityRole="button"
                accessibilityLabel={`Practice ${letter.nameEnglish}`}
                style={({ pressed }) => [styles.missingLetterCard, pressed && styles.pressed]}
                onPress={() => navigation.navigate('LetterLesson', { letterId: letter.id })}
              >
                <Text style={styles.missingLetter}>{letter.arabic}</Text>
                <Text style={styles.missingLetterName}>{letter.nameEnglish}</Text>
              </Pressable>
            ))}
          </View>
        </SectionPanel>
      ) : null}

      <SectionPanel title={t('harakatIntro')} caption="Short vowels children meet before Quran reading." tone="plain">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open harakat lesson"
          style={({ pressed }) => [styles.harakatAction, pressed && styles.pressed]}
          onPress={() => navigation.navigate('HarakatLesson')}
        >
          <Text style={styles.harakatActionText}>Open harakat lesson</Text>
        </Pressable>
        <View style={styles.harakatGrid}>
          {harakat.slice(0, 5).map((item) => (
            <View key={item.id} style={styles.harakahCard}>
              <Text style={styles.harakahMark}>{item.mark}</Text>
              <Text style={styles.harakahName}>{item.englishName}</Text>
              <Text style={styles.harakahArabic}>{item.arabicName}</Text>
              <Text style={styles.harakahHint}>{item.soundHint}</Text>
            </View>
          ))}
        </View>
      </SectionPanel>

      {plan.currentReadable ? (
        <>
          <SectionPanel title={t('matchHarakah')} caption="Pick the vowel mark that matches the sound." tone="cool">
            <Text style={styles.bigCombo}>{targetLetter.arabic + targetHarakah.mark}</Text>
            <View style={styles.optionRow}>
              {harakahOptions.map((item) => (
                <Pressable key={item.id} style={styles.option} onPress={() => answerHarakah(item.id)}>
                  <Text style={styles.optionText}>{item.englishName}</Text>
                  <Text style={styles.optionArabic}>{item.mark}</Text>
                </Pressable>
              ))}
            </View>
          </SectionPanel>

          <SectionPanel title={t('findInPracticeWord')} caption={`${targetLetter.nameEnglish} / ${targetLetter.nameArabic}`} tone="plain">
            <Text style={styles.word}>{word.arabic}</Text>
            <View style={styles.optionRow}>
              {word.targetLetterIds.map((letterId) => {
                const item = getLetterById(letterId) ?? arabicLetters[0];
                return (
                  <Pressable key={letterId} style={styles.letterOption} onPress={() => answerLetter(letterId)}>
                    <Text style={styles.letterOptionText}>{item.arabic}</Text>
                  </Pressable>
                );
              })}
            </View>
          </SectionPanel>

          <SectionPanel title={t('listenPick')} caption={t('audioPlaceholder')} tone="plain">
            <AudioButton label={t('playAudio')} audioKey={word.audioKey} kind="practiceWord" />
          </SectionPanel>
        </>
      ) : null}

      {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}
    </Screen>
  );
};

const styles = StyleSheet.create({
  wordHero: {
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#E6D4A6',
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.xs,
  },
  wordHeroText: {
    color: colors.primaryDark,
    fontSize: 58,
    lineHeight: 72,
    fontWeight: '900',
    writingDirection: 'rtl',
  },
  wordHeroLabel: {
    ...typography.caption,
    color: colors.placeholder,
  },
  missingGrid: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  missingLetterCard: {
    minWidth: 96,
    minHeight: 94,
    flexGrow: 1,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#C9DED6',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    gap: spacing.xs,
  },
  missingLetter: {
    color: colors.primaryDark,
    fontSize: 38,
    lineHeight: 48,
    fontWeight: '900',
    writingDirection: 'rtl',
  },
  missingLetterName: {
    ...typography.caption,
    color: colors.muted,
  },
  harakatGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  harakatAction: {
    minHeight: 48,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  harakatActionText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '900',
  },
  harakahCard: {
    minWidth: 96,
    flexGrow: 1,
    backgroundColor: colors.surfaceCool,
    borderRadius: radii.lg,
    padding: spacing.sm,
    alignItems: 'center',
  },
  harakahMark: {
    color: colors.primaryDark,
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '900',
  },
  harakahName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '900',
  },
  harakahArabic: {
    color: colors.muted,
    fontSize: 14,
    writingDirection: 'rtl',
  },
  harakahHint: {
    ...typography.caption,
    color: colors.text,
  },
  bigCombo: {
    color: colors.primaryDark,
    fontSize: 76,
    lineHeight: 92,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  option: {
    minHeight: 58,
    minWidth: 116,
    flexGrow: 1,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
  },
  optionText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  optionArabic: {
    color: colors.primaryDark,
    fontSize: 25,
    writingDirection: 'rtl',
  },
  word: {
    color: colors.primaryDark,
    fontSize: 54,
    lineHeight: 68,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  letterOption: {
    width: 62,
    height: 62,
    borderRadius: radii.lg,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterOptionText: {
    color: colors.text,
    fontSize: 34,
    fontWeight: '900',
    writingDirection: 'rtl',
  },
  feedback: {
    color: colors.success,
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
    backgroundColor: '#EAF6EE',
    borderRadius: radii.pill,
    paddingVertical: spacing.sm,
  },
  pressed: {
    opacity: 0.8,
  },
});
