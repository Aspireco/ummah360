export interface ParentGateChallenge {
  question: string;
  answer: number;
}

const hashSeed = (seed: string): number =>
  seed.split('').reduce((sum, character) => sum + character.charCodeAt(0), 0);

export const createParentGateChallenge = (seed: string): ParentGateChallenge => {
  const hash = hashSeed(seed || 'quran-garden');
  const first = 4 + (hash % 6);
  const second = 3 + (Math.floor(hash / 7) % 6);

  return {
    question: `${first} + ${second} = ?`,
    answer: first + second,
  };
};

export const validateParentGateAnswer = (
  answer: string,
  challenge: ParentGateChallenge,
): boolean => Number.parseInt(answer.trim(), 10) === challenge.answer;
