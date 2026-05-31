import { describe, it, expect } from '@jest/globals';
import { getDailyWord, getPuzzleDate, WORD_SET, VALID_WORDS } from './words.js';

describe('words', () => {
  it('returns a valid 5-letter word for today', () => {
    const word = getDailyWord();
    expect(word).toHaveLength(5);
    expect(WORD_SET.has(word)).toBe(true);
  });

  it('returns deterministic daily word for same date', () => {
    const date = new Date('2025-06-01T12:00:00Z');
    expect(getDailyWord(date)).toBe(getDailyWord(date));
  });

  it('returns different words on different days', () => {
    const d1 = new Date('2025-06-01T12:00:00Z');
    const d2 = new Date('2025-06-02T12:00:00Z');
    expect(getDailyWord(d1)).not.toBe(getDailyWord(d2));
  });

  it('formats puzzle date as YYYY-MM-DD', () => {
    expect(getPuzzleDate(new Date('2025-06-01T15:30:00Z'))).toBe('2025-06-01');
  });

  it('word set contains all valid words', () => {
    expect(WORD_SET.size).toBeGreaterThan(100);
    for (const word of VALID_WORDS) {
      expect(word).toHaveLength(5);
    }
  });
});
