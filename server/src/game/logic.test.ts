import { describe, it, expect } from '@jest/globals';
import { evaluateGuess, isWinningGuess, validateHardMode } from './logic.js';

describe('evaluateGuess', () => {
  it('marks all letters correct for exact match', () => {
    const result = evaluateGuess('CRANE', 'CRANE');
    expect(result.every((r) => r.result === 'correct')).toBe(true);
  });

  it('handles duplicate letters correctly (classic Wordle rules)', () => {
    const result = evaluateGuess('SPEED', 'ERASE');
    expect(result[0].result).toBe('present'); // S
    expect(result[1].result).toBe('absent');  // P
    expect(result[2].result).toBe('present'); // E
    expect(result[3].result).toBe('present'); // E
    expect(result[4].result).toBe('absent');  // D
  });

  it('marks present letters in wrong position', () => {
    const result = evaluateGuess('REACT', 'CRANE');
    expect(result[0].result).toBe('present'); // R
    expect(result[2].result).toBe('correct'); // A
    expect(result[4].result).toBe('absent'); // T
  });
});

describe('isWinningGuess', () => {
  it('returns true for matching words', () => {
    expect(isWinningGuess('crane', 'CRANE')).toBe(true);
  });

  it('returns false for non-matching words', () => {
    expect(isWinningGuess('SLATE', 'CRANE')).toBe(false);
  });
});

describe('validateHardMode', () => {
  it('requires green letters to stay in place', () => {
    const prevGuesses = ['STARE'];
    const prevResults = [evaluateGuess('STARE', 'CRANE')];
    const error = validateHardMode('BROKE', prevGuesses, prevResults, 'CRANE');
    expect(error).toMatch(/position 3/);
  });

  it('requires yellow letters to appear in guess', () => {
    const prevGuesses = ['REACT'];
    const prevResults = [evaluateGuess('REACT', 'CRANE')];
    const error = validateHardMode('SLATE', prevGuesses, prevResults, 'CRANE');
    expect(error).toMatch(/must contain R/);
  });

  it('returns null for valid hard mode guess', () => {
    const prevGuesses = ['STARE'];
    const prevResults = [evaluateGuess('STARE', 'CRANE')];
    const error = validateHardMode('CRANE', prevGuesses, prevResults, 'CRANE');
    expect(error).toBeNull();
  });
});
