import { describe, it, expect } from '@jest/globals';
import { assignVariant } from '../services/gameService.js';

describe('assignVariant', () => {
  it('returns control or variant deterministically', () => {
    const v1 = assignVariant('session-abc-123');
    const v2 = assignVariant('session-abc-123');
    expect(v1).toBe(v2);
    expect(['control', 'variant']).toContain(v1);
  });

  it('can produce both variants for different sessions', () => {
    const variants = new Set([
      assignVariant('a'),
      assignVariant('b'),
      assignVariant('c'),
      assignVariant('d'),
      assignVariant('e'),
    ]);
    expect(variants.size).toBeGreaterThan(1);
  });
});
