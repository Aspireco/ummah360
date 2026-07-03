import { arabicLetters, getLetterById } from '@/data/arabicLetters';
import { practiceWords, type PracticeWord } from '@/data/practiceWords';
import type { ArabicLetter } from '@/types/letter';
import type { ChildProgress } from '@/types/progress';

export interface PracticeWordPlan {
  safeLabel: 'Practice words only. Not Quran text.';
  currentWord: PracticeWord;
  currentReadable: boolean;
  missingLetters: ArabicLetter[];
  readableWords: PracticeWord[];
  lockedWords: PracticeWord[];
}

const hasReaderPlacement = (progress: ChildProgress): boolean => progress.profile?.placementLevel === 'reader';

const getMissingLetters = (progress: ChildProgress, word: PracticeWord): ArabicLetter[] => {
  if (hasReaderPlacement(progress)) {
    return [];
  }

  return word.targetLetterIds
    .filter((letterId) => !progress.lettersLearned.includes(letterId))
    .map((letterId) => getLetterById(letterId))
    .filter((letter): letter is ArabicLetter => Boolean(letter));
};

const canReadWord = (progress: ChildProgress, word: PracticeWord): boolean =>
  hasReaderPlacement(progress) || getMissingLetters(progress, word).length === 0;

export const createPracticeWordPlan = (progress: ChildProgress): PracticeWordPlan => {
  const readableWords = practiceWords.filter((word) => canReadWord(progress, word));
  const lockedWords = practiceWords.filter((word) => !canReadWord(progress, word));
  const currentWord = readableWords[0] ?? practiceWords[0];
  const fallbackWord = currentWord ?? {
    id: 'empty-practice-word',
    arabic: '',
    meaning: '',
    targetLetterIds: arabicLetters.slice(0, 1).map((letter) => letter.id),
    audioKey: '',
    isQuranic: false,
    label: 'practice_word' as const,
    verification: {
      status: 'placeholder' as const,
      sourceName: 'Practice word placeholder set',
      sourceReference: 'No practice words loaded.',
      verifiedBy: '',
      verifiedDate: '',
    },
  };

  return {
    safeLabel: 'Practice words only. Not Quran text.',
    currentWord: fallbackWord,
    currentReadable: canReadWord(progress, fallbackWord),
    missingLetters: getMissingLetters(progress, fallbackWord),
    readableWords,
    lockedWords,
  };
};
