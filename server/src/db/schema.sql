-- Users / sessions
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id VARCHAR(64) UNIQUE NOT NULL,
  ab_variant VARCHAR(16) NOT NULL CHECK (ab_variant IN ('control', 'variant')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Daily games
CREATE TABLE IF NOT EXISTS games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  puzzle_date DATE NOT NULL,
  target_word VARCHAR(5) NOT NULL,
  hard_mode BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(16) NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'won', 'lost')),
  guesses JSONB NOT NULL DEFAULT '[]'::jsonb,
  guess_count INT NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, puzzle_date)
);

-- Guess-level events for observability / analytics
CREATE TABLE IF NOT EXISTS guess_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  guess_number INT NOT NULL,
  word VARCHAR(5) NOT NULL,
  result JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Streak tracking
CREATE TABLE IF NOT EXISTS streaks (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  current_streak INT NOT NULL DEFAULT 0,
  max_streak INT NOT NULL DEFAULT 0,
  last_played_date DATE,
  games_played INT NOT NULL DEFAULT 0,
  games_won INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- A/B experiment completion events
CREATE TABLE IF NOT EXISTS experiment_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  variant VARCHAR(16) NOT NULL,
  event_type VARCHAR(32) NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_games_user_date ON games(user_id, puzzle_date);
CREATE INDEX IF NOT EXISTS idx_experiment_variant ON experiment_events(variant, event_type);
CREATE INDEX IF NOT EXISTS idx_guess_events_game ON guess_events(game_id);
