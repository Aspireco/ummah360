import type { ArabicLetter } from '@/types/letter';

export type LetterFormKind = 'isolated' | 'beginning' | 'middle' | 'end';

export interface LetterFormItem {
  kind: LetterFormKind;
  label: string;
  form: string;
}

export interface LetterFormChallenge {
  forms: LetterFormItem[];
  target: LetterFormItem;
  options: LetterFormItem[];
  prompt: string;
}

export interface LetterFormAnswerResult {
  correct: boolean;
  feedbackKey: 'greatJob' | 'tryAgain';
}

export const getLetterFormItems = (letter: ArabicLetter): LetterFormItem[] => [
  {
    kind: 'isolated',
    label: 'Isolated',
    form: letter.isolatedForm,
  },
  {
    kind: 'beginning',
    label: 'Beginning',
    form: letter.beginningForm,
  },
  {
    kind: 'middle',
    label: 'Middle',
    form: letter.middleForm,
  },
  {
    kind: 'end',
    label: 'End',
    form: letter.endForm,
  },
];

const chooseTarget = (forms: LetterFormItem[]): LetterFormItem =>
  forms.find((form) => form.kind !== 'isolated' && form.form !== forms[0]?.form) ?? forms[0];

export const createLetterFormChallenge = (letter: ArabicLetter): LetterFormChallenge => {
  const forms = getLetterFormItems(letter);
  const target = chooseTarget(forms);

  return {
    forms,
    target,
    options: forms,
    prompt: `Find the ${target.label.toLowerCase()} shape.`,
  };
};

export const checkLetterFormAnswer = (
  selectedKind: LetterFormKind,
  targetKind: LetterFormKind,
): LetterFormAnswerResult => ({
  correct: selectedKind === targetKind,
  feedbackKey: selectedKind === targetKind ? 'greatJob' : 'tryAgain',
});
