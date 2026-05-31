export type LetterResult = 'correct' | 'present' | 'absent';

export interface GuessResult {
  letter: string;
  result: LetterResult;
}

export function evaluateGuess(guess: string, target: string): GuessResult[] {
  const normalizedGuess = guess.toUpperCase();
  const normalizedTarget = target.toUpperCase();

  if (normalizedGuess.length !== 5 || normalizedTarget.length !== 5) {
    throw new Error('Guess and target must be 5 letters');
  }

  const results: LetterResult[] = Array(5).fill('absent');
  const targetCounts: Record<string, number> = {};

  for (const letter of normalizedTarget) {
    targetCounts[letter] = (targetCounts[letter] ?? 0) + 1;
  }

  for (let i = 0; i < 5; i++) {
    if (normalizedGuess[i] === normalizedTarget[i]) {
      results[i] = 'correct';
      targetCounts[normalizedGuess[i]]--;
    }
  }

  for (let i = 0; i < 5; i++) {
    if (results[i] === 'correct') continue;
    const letter = normalizedGuess[i];
    if ((targetCounts[letter] ?? 0) > 0) {
      results[i] = 'present';
      targetCounts[letter]--;
    }
  }

  return normalizedGuess.split('').map((letter, index) => ({
    letter,
    result: results[index],
  }));
}

export function validateHardMode(
  guess: string,
  previousGuesses: string[],
  previousResults: GuessResult[][],
  target: string
): string | null {
  if (previousGuesses.length === 0) return null;

  const normalizedGuess = guess.toUpperCase();

  for (let i = 0; i < previousGuesses.length; i++) {
    const prevGuess = previousGuesses[i].toUpperCase();
    const prevResult = previousResults[i];

    for (let j = 0; j < 5; j++) {
      if (prevResult[j].result === 'correct' && normalizedGuess[j] !== prevGuess[j]) {
        return `Hard mode: position ${j + 1} must be ${prevGuess[j]}`;
      }
    }

    for (let j = 0; j < 5; j++) {
      if (prevResult[j].result === 'present') {
        const letter = prevGuess[j];
        const countInGuess = [...normalizedGuess].filter((l) => l === letter).length;
        const requiredMin = previousResults
          .slice(0, i + 1)
          .flat()
          .filter((r) => r.letter === letter && r.result !== 'absent').length;
        const usedInEarlierPositions = previousGuesses
          .slice(0, i)
          .flatMap((g) => g.toUpperCase().split(''))
          .filter((l) => l === letter).length;

        if (countInGuess + usedInEarlierPositions < requiredMin) {
          return `Hard mode: guess must contain ${letter}`;
        }
      }
    }
  }

  // Simpler hard mode: revealed greens must stay, yellows must appear somewhere
  const lastResults = previousResults[previousResults.length - 1];
  const lastGuess = previousGuesses[previousGuesses.length - 1].toUpperCase();

  for (let j = 0; j < 5; j++) {
    if (lastResults[j].result === 'correct' && normalizedGuess[j] !== lastGuess[j]) {
      return `Hard mode: position ${j + 1} must be ${lastGuess[j]}`;
    }
  }

  for (const { letter, result } of lastResults) {
    if (result === 'present' && !normalizedGuess.includes(letter)) {
      return `Hard mode: guess must contain ${letter}`;
    }
  }

  void target;
  return null;
}

export function isWinningGuess(guess: string, target: string): boolean {
  return guess.toUpperCase() === target.toUpperCase();
}
