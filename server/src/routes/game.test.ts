import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import request from 'supertest';

const mockGetOrCreateUser = jest.fn();
const mockGetOrCreateGame = jest.fn();
const mockRecordGuess = jest.fn();
const mockUpdateGameAfterGuess = jest.fn();
const mockUpdateStreak = jest.fn();
const mockRecordExperimentEvent = jest.fn();
const mockGetStreak = jest.fn();
const mockGetExperimentStats = jest.fn();

jest.unstable_mockModule('../services/gameService.js', () => ({
  getOrCreateUser: mockGetOrCreateUser,
  getOrCreateGame: mockGetOrCreateGame,
  recordGuess: mockRecordGuess,
  updateGameAfterGuess: mockUpdateGameAfterGuess,
  updateStreak: mockUpdateStreak,
  recordExperimentEvent: mockRecordExperimentEvent,
  getStreak: mockGetStreak,
  getExperimentStats: mockGetExperimentStats,
  assignVariant: (id: string) => (id.length % 2 === 0 ? 'control' : 'variant'),
}));

const { createApp } = await import('../index.js');
const app = createApp();

const baseGame = {
  id: 'game-1',
  user_id: 'user-1',
  puzzle_date: '2025-06-01',
  target_word: 'CRANE',
  hard_mode: false,
  status: 'in_progress' as const,
  guesses: [] as string[],
  guess_count: 0,
  completed_at: null,
  created_at: new Date(),
};

describe('game routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetOrCreateUser.mockResolvedValue({
      id: 'user-1',
      session_id: 'sess-1',
      ab_variant: 'control',
      created_at: new Date(),
    });
    mockGetOrCreateGame.mockResolvedValue({ ...baseGame });
    mockGetStreak.mockResolvedValue({
      user_id: 'user-1',
      current_streak: 3,
      max_streak: 5,
      games_played: 10,
      games_won: 7,
    });
    mockGetExperimentStats.mockResolvedValue([
      { variant: 'control', sessions: 10, completions: 7, completion_rate: 70, avg_guesses_on_win: 4.2 },
      { variant: 'variant', sessions: 12, completions: 10, completion_rate: 83.3, avg_guesses_on_win: 3.9 },
    ]);
  });

  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('GET /api/session returns game session', async () => {
    const res = await request(app).get('/api/session').set('x-session-id', 'sess-1');
    expect(res.status).toBe(200);
    expect(res.body.variant).toBe('control');
    expect(res.body.game.status).toBe('in_progress');
    expect(mockRecordExperimentEvent).toHaveBeenCalledWith('user-1', 'control', 'session_start', expect.any(Object));
  });

  it('POST /api/guess rejects invalid word length', async () => {
    const res = await request(app)
      .post('/api/guess')
      .set('x-session-id', 'sess-1')
      .send({ word: 'HI' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/5 letters/);
  });

  it('POST /api/guess rejects unknown words', async () => {
    const res = await request(app)
      .post('/api/guess')
      .set('x-session-id', 'sess-1')
      .send({ word: 'ZZZZZ' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/word list/);
  });

  it('POST /api/guess accepts valid guess and records win', async () => {
    mockUpdateGameAfterGuess.mockResolvedValue({
      ...baseGame,
      guesses: ['CRANE'],
      guess_count: 1,
      status: 'won',
      completed_at: new Date(),
    });

    const res = await request(app)
      .post('/api/guess')
      .set('x-session-id', 'sess-1')
      .send({ word: 'CRANE' });

    expect(res.status).toBe(200);
    expect(res.body.won).toBe(true);
    expect(mockRecordGuess).toHaveBeenCalled();
    expect(mockUpdateStreak).toHaveBeenCalled();
  });

  it('GET /api/stats/ab returns experiment stats', async () => {
    const res = await request(app).get('/api/stats/ab');
    expect(res.status).toBe(200);
    expect(res.body.stats).toHaveLength(2);
    expect(res.body.experiment).toBe('tile_animation');
  });

  it('POST /api/guess rejects when game is finished', async () => {
    mockGetOrCreateGame.mockResolvedValue({
      ...baseGame,
      status: 'won',
      guesses: ['CRANE'],
      guess_count: 1,
    });

    const res = await request(app)
      .post('/api/guess')
      .set('x-session-id', 'sess-1')
      .send({ word: 'SLATE' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already finished/);
  });
});
