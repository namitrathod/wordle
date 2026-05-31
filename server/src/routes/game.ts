import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import * as Sentry from '@sentry/node';
import { getDailyWord, getPuzzleDate, WORD_SET } from '../data/words.js';
import { evaluateGuess, isWinningGuess, validateHardMode } from '../game/logic.js';
import {
  getOrCreateUser,
  getOrCreateGame,
  recordGuess,
  updateGameAfterGuess,
  updateStreak,
  recordExperimentEvent,
  getExperimentStats,
  getStreak,
} from '../services/gameService.js';
import type { Game } from '../services/gameService.js';

export const gameRouter = Router();

const SESSION_HEADER = 'x-session-id';

function getSessionId(req: { headers: Record<string, string | string[] | undefined> }): string {
  const header = req.headers[SESSION_HEADER];
  if (typeof header === 'string' && header.length > 0) return header;
  return uuidv4();
}

gameRouter.get('/session', async (req, res, next) => {
  try {
    const sessionId = getSessionId(req);
    const user = await getOrCreateUser(sessionId);
    const puzzleDate = getPuzzleDate();
    const game = await getOrCreateGame(user.id, puzzleDate, getDailyWord());
    const streak = await getStreak(user.id);

    await recordExperimentEvent(user.id, user.ab_variant, 'session_start', {
      puzzleDate,
    });

    res.json({
      sessionId,
      variant: user.ab_variant,
      puzzleDate,
      game: sanitizeGame(game),
      streak,
    });
  } catch (err) {
    next(err);
  }
});

gameRouter.post('/guess', async (req, res, next) => {
  try {
    const sessionId = getSessionId(req);
    const { word, hardMode } = req.body as { word?: string; hardMode?: boolean };

    if (!word || typeof word !== 'string' || word.length !== 5) {
      res.status(400).json({ error: 'Guess must be exactly 5 letters' });
      return;
    }

    const normalized = word.toUpperCase();
    if (!WORD_SET.has(normalized)) {
      res.status(400).json({ error: 'Not in word list' });
      return;
    }

    const user = await getOrCreateUser(sessionId);
    const puzzleDate = getPuzzleDate();
    let game = await getOrCreateGame(user.id, puzzleDate, getDailyWord());

    if (game.status !== 'in_progress') {
      res.status(400).json({ error: 'Game already finished' });
      return;
    }

    if (game.guess_count >= 6) {
      res.status(400).json({ error: 'No guesses remaining' });
      return;
    }

    const previousGuesses = game.guesses ?? [];
    const previousResults = previousGuesses.map((g) => evaluateGuess(g, game.target_word));

    if (hardMode || game.hard_mode) {
      const hardError = validateHardMode(normalized, previousGuesses, previousResults, game.target_word);
      if (hardError) {
        res.status(400).json({ error: hardError });
        return;
      }
    }

    const result = evaluateGuess(normalized, game.target_word);
    const guessNumber = game.guess_count + 1;

    await recordGuess(game.id, guessNumber, normalized, result);

    Sentry.addBreadcrumb({
      category: 'game',
      message: 'guess_submitted',
      data: { guessNumber, word: normalized, sessionId },
      level: 'info',
    });

    let status: 'in_progress' | 'won' | 'lost' = 'in_progress';
    if (isWinningGuess(normalized, game.target_word)) {
      status = 'won';
    } else if (guessNumber >= 6) {
      status = 'lost';
    }

    game = await updateGameAfterGuess(game, normalized, status);

    if (status !== 'in_progress') {
      await updateStreak(user.id, puzzleDate, status === 'won');
      await recordExperimentEvent(user.id, user.ab_variant, 'game_completed', {
        status,
        guessCount: game.guess_count,
        variant: user.ab_variant,
      });
    } else {
      await recordExperimentEvent(user.id, user.ab_variant, 'guess_made', {
        guessNumber,
      });
    }

    const streak = await getStreak(user.id);

    res.json({
      result,
      game: sanitizeGame(game),
      streak,
      won: status === 'won',
      lost: status === 'lost',
    });
  } catch (err) {
    next(err);
  }
});

gameRouter.post('/settings', async (req, res, next) => {
  try {
    const sessionId = getSessionId(req);
    const { hardMode } = req.body as { hardMode?: boolean };
    const user = await getOrCreateUser(sessionId);
    const puzzleDate = getPuzzleDate();
    const game = await getOrCreateGame(user.id, puzzleDate, getDailyWord());

    if (game.guess_count > 0) {
      res.status(400).json({ error: 'Hard mode can only be toggled before first guess' });
      return;
    }

    const { query } = await import('../db/pool.js');
    const updated = await query(
      'UPDATE games SET hard_mode = $1 WHERE id = $2 RETURNING *',
      [Boolean(hardMode), game.id]
    );

    res.json({ game: sanitizeGame(updated.rows[0] as Game) });
  } catch (err) {
    next(err);
  }
});

gameRouter.get('/stats/ab', async (_req, res, next) => {
  try {
    const stats = await getExperimentStats();
    res.json({ experiment: process.env.AB_EXPERIMENT_NAME ?? 'tile_animation', stats });
  } catch (err) {
    next(err);
  }
});

gameRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

function sanitizeGame(game: {
  id: string;
  puzzle_date: string;
  hard_mode: boolean;
  status: string;
  guesses: string[];
  guess_count: number;
  completed_at: Date | null;
  target_word?: string;
  status_finished?: boolean;
}) {
  const finished = game.status === 'won' || game.status === 'lost';
  return {
    id: game.id,
    puzzleDate: game.puzzle_date,
    hardMode: game.hard_mode,
    status: game.status,
    guesses: game.guesses ?? [],
    guessCount: game.guess_count,
    completedAt: game.completed_at,
    targetWord: finished ? game.target_word : undefined,
  };
}
