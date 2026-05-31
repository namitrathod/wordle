import { describe, it, expect } from 'vitest';
import { KEYBOARD_ROWS, MAX_GUESSES, WORD_LENGTH } from '../lib/api';

describe('game constants', () => {
  it('has 6 guess rows', () => {
    expect(MAX_GUESSES).toBe(6);
  });

  it('uses 5-letter words', () => {
    expect(WORD_LENGTH).toBe(5);
  });

  it('keyboard covers A-Z plus enter and backspace', () => {
    const allKeys = KEYBOARD_ROWS.flat();
    expect(allKeys).toContain('ENTER');
    expect(allKeys).toContain('BACK');
    expect(allKeys.filter((k) => k.length === 1)).toHaveLength(26);
  });
});
