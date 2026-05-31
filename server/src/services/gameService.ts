import type { GuessResult } from '../game/logic.js';

export type AbVariant = 'control' | 'variant';
export type GameStatus = 'in_progress' | 'won' | 'lost';

export interface User {
  id: string;
  session_id: string;
  ab_variant: AbVariant;
  created_at: Date;
}

export interface Game {
  id: string;
  user_id: string;
  puzzle_date: string;
  target_word: string;
  hard_mode: boolean;
  status: GameStatus;
  guesses: string[];
  guess_count: number;
  completed_at: Date | null;
  created_at: Date;
}

export interface Streak {
  user_id: string;
  current_streak: number;
  max_streak: number;
  last_played_date: string | null;
  games_played: number;
  games_won: number;
}

export interface ExperimentStats {
  variant: AbVariant;
  sessions: number;
  completions: number;
  completion_rate: number;
  avg_guesses_on_win: number;
}

export function assignVariant(sessionId: string): AbVariant {
  let hash = 0;
  for (let i = 0; i < sessionId.length; i++) {
    hash = (hash * 31 + sessionId.charCodeAt(i)) >>> 0;
  }
  return hash % 2 === 0 ? 'control' : 'variant';
}

export async function getOrCreateUser(sessionId: string) {
  const { query } = await import('../db/pool.js');
  const existing = await query<User>(
    'SELECT * FROM users WHERE session_id = $1',
    [sessionId]
  );
  if (existing.rows[0]) return existing.rows[0];

  const variant = assignVariant(sessionId);
  const created = await query<User>(
    `INSERT INTO users (session_id, ab_variant) VALUES ($1, $2) RETURNING *`,
    [sessionId, variant]
  );
  return created.rows[0];
}

export async function getOrCreateGame(userId: string, puzzleDate: string, targetWord: string) {
  const { query } = await import('../db/pool.js');
  const existing = await query<Game>(
    'SELECT * FROM games WHERE user_id = $1 AND puzzle_date = $2',
    [userId, puzzleDate]
  );
  if (existing.rows[0]) return existing.rows[0];

  const created = await query<Game>(
    `INSERT INTO games (user_id, puzzle_date, target_word)
     VALUES ($1, $2, $3) RETURNING *`,
    [userId, puzzleDate, targetWord]
  );

  await query(
    `INSERT INTO streaks (user_id) VALUES ($1)
     ON CONFLICT (user_id) DO NOTHING`,
    [userId]
  );

  return created.rows[0];
}

export async function recordGuess(
  gameId: string,
  guessNumber: number,
  word: string,
  result: GuessResult[]
) {
  const { query } = await import('../db/pool.js');
  await query(
    `INSERT INTO guess_events (game_id, guess_number, word, result)
     VALUES ($1, $2, $3, $4)`,
    [gameId, guessNumber, word, JSON.stringify(result)]
  );
}

export async function updateGameAfterGuess(
  game: Game,
  guess: string,
  status: GameStatus
) {
  const { query } = await import('../db/pool.js');
  const guesses = [...game.guesses, guess];
  const guessCount = guesses.length;
  const completedAt = status !== 'in_progress' ? new Date() : null;

  const updated = await query<Game>(
    `UPDATE games SET guesses = $1, guess_count = $2, status = $3, completed_at = $4
     WHERE id = $5 RETURNING *`,
    [JSON.stringify(guesses), guessCount, status, completedAt, game.id]
  );
  return updated.rows[0];
}

export async function updateStreak(userId: string, puzzleDate: string, won: boolean) {
  const { query } = await import('../db/pool.js');
  const streakResult = await query<Streak>('SELECT * FROM streaks WHERE user_id = $1', [userId]);
  const streak = streakResult.rows[0];

  if (!streak) return null;

  const lastDate = streak.last_played_date;
  let currentStreak = streak.current_streak;

  if (won) {
    if (lastDate) {
      const prev = new Date(lastDate);
      const curr = new Date(puzzleDate);
      const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400000);
      currentStreak = diffDays === 1 ? currentStreak + 1 : 1;
    } else {
      currentStreak = 1;
    }
  } else {
    currentStreak = 0;
  }

  const updated = await query<Streak>(
    `UPDATE streaks SET
       current_streak = $1,
       max_streak = GREATEST(max_streak, $1),
       last_played_date = $2,
       games_played = games_played + 1,
       games_won = games_won + $3,
       updated_at = NOW()
     WHERE user_id = $4 RETURNING *`,
    [currentStreak, puzzleDate, won ? 1 : 0, userId]
  );
  return updated.rows[0];
}

export async function recordExperimentEvent(
  userId: string,
  variant: AbVariant,
  eventType: string,
  metadata: Record<string, unknown> = {}
) {
  const { query } = await import('../db/pool.js');
  await query(
    `INSERT INTO experiment_events (user_id, variant, event_type, metadata)
     VALUES ($1, $2, $3, $4)`,
    [userId, variant, eventType, JSON.stringify(metadata)]
  );
}

export async function getExperimentStats(): Promise<ExperimentStats[]> {
  const { query } = await import('../db/pool.js');

  const sessions = await query<{ variant: AbVariant; count: string }>(
    `SELECT ab_variant AS variant, COUNT(*)::text AS count FROM users GROUP BY ab_variant`
  );

  const completions = await query<{ variant: AbVariant; count: string }>(
    `SELECT u.ab_variant AS variant, COUNT(DISTINCT ee.user_id)::text AS count
     FROM experiment_events ee
     JOIN users u ON u.id = ee.user_id
     WHERE ee.event_type = 'game_completed'
     GROUP BY u.ab_variant`
  );

  const avgGuesses = await query<{ variant: AbVariant; avg: string }>(
    `SELECT u.ab_variant AS variant, COALESCE(AVG(g.guess_count), 0)::text AS avg
     FROM games g
     JOIN users u ON u.id = g.user_id
     WHERE g.status = 'won'
     GROUP BY u.ab_variant`
  );

  const sessionMap = Object.fromEntries(
    sessions.rows.map((r) => [r.variant, parseInt(r.count, 10)])
  ) as Record<AbVariant, number>;
  const completionMap = Object.fromEntries(
    completions.rows.map((r) => [r.variant, parseInt(r.count, 10)])
  ) as Partial<Record<AbVariant, number>>;
  const avgMap = Object.fromEntries(
    avgGuesses.rows.map((r) => [r.variant, parseFloat(r.avg)])
  ) as Partial<Record<AbVariant, number>>;

  return (['control', 'variant'] as AbVariant[]).map((variant) => {
    const s = sessionMap[variant] ?? 0;
    const c = completionMap[variant] ?? 0;
    return {
      variant,
      sessions: s,
      completions: c,
      completion_rate: s > 0 ? Math.round((c / s) * 1000) / 10 : 0,
      avg_guesses_on_win: Math.round((avgMap[variant] ?? 0) * 10) / 10,
    };
  });
}

export async function getStreak(userId: string) {
  const { query } = await import('../db/pool.js');
  const result = await query<Streak>('SELECT * FROM streaks WHERE user_id = $1', [userId]);
  return result.rows[0] ?? null;
}
