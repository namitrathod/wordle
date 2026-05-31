import { useCallback, useEffect, useState } from 'react';
import {
  initSession,
  submitGuess,
  updateSettings,
  getColorblindMode,
  setColorblindMode,
  MAX_GUESSES,
  WORD_LENGTH,
  type AbVariant,
  type GameState,
  type Streak,
  type LetterResult,
} from './lib/api';
import { trackGuess, trackGameComplete, trackSessionStart } from './lib/sentry';
import { GameBoard } from './components/GameBoard';
import { Keyboard } from './components/Keyboard';
import { Header } from './components/Header';
import { StatsDashboard } from './components/StatsDashboard';
import './App.css';

export interface TileState {
  letter: string;
  result: LetterResult;
  revealed: boolean;
}

function buildBoard(guesses: string[], results: LetterResult[][]): TileState[][] {
  const board: TileState[][] = Array.from({ length: MAX_GUESSES }, () =>
    Array.from({ length: WORD_LENGTH }, () => ({ letter: '', result: 'empty' as LetterResult, revealed: false }))
  );

  guesses.forEach((guess, rowIndex) => {
    const rowResults = results[rowIndex] ?? [];
    guess.split('').forEach((letter, colIndex) => {
      board[rowIndex][colIndex] = {
        letter,
        result: rowResults[colIndex] ?? 'empty',
        revealed: true,
      };
    });
  });

  return board;
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [variant, setVariant] = useState<AbVariant>('control');
  const [game, setGame] = useState<GameState | null>(null);
  const [streak, setStreak] = useState<Streak | null>(null);
  const [currentGuess, setCurrentGuess] = useState('');
  const [results, setResults] = useState<LetterResult[][]>([]);
  const [hardMode, setHardMode] = useState(false);
  const [colorblind, setColorblind] = useState(getColorblindMode());
  const [message, setMessage] = useState('');
  const [shake, setShake] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [animatingRow, setAnimatingRow] = useState<number | null>(null);
  const [keyboardState, setKeyboardState] = useState<Record<string, LetterResult>>({});

  useEffect(() => {
    initSession()
      .then((session) => {
        setVariant(session.variant);
        setGame(session.game);
        setHardMode(session.game.hardMode);
        setStreak(session.streak);
        trackSessionStart(session.variant);
      })
      .catch(() => setMessage('Failed to connect to server'))
      .finally(() => setLoading(false));
  }, []);

  const showMessage = useCallback((msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 2000);
  }, []);

  const updateKeyboardFromResult = useCallback(
    (_guess: string, rowResults: { letter: string; result: LetterResult }[]) => {
      setKeyboardState((prev) => {
        const next = { ...prev };
        const priority: Record<LetterResult, number> = {
          correct: 3,
          present: 2,
          absent: 1,
          empty: 0,
        };
        rowResults.forEach(({ letter, result }) => {
          const key = letter.toUpperCase();
          if (!next[key] || priority[result] > priority[next[key]]) {
            next[key] = result;
          }
        });
        return next;
      });
    },
    []
  );

  const handleSubmit = useCallback(async () => {
    if (!game || game.status !== 'in_progress') return;
    if (currentGuess.length !== WORD_LENGTH) {
      setShake(true);
      showMessage('Not enough letters');
      setTimeout(() => setShake(false), 600);
      return;
    }

    try {
      const rowIndex = game.guessCount;
      if (variant === 'variant') setAnimatingRow(rowIndex);

      const response = await submitGuess(currentGuess, hardMode);
      const rowResults = response.result.map((r) => r.result);

      setResults((prev) => [...prev, rowResults]);
      setGame(response.game);
      setStreak(response.streak);
      updateKeyboardFromResult(currentGuess, response.result);
      trackGuess(rowIndex + 1, currentGuess);

      if (variant === 'variant') {
        setTimeout(() => setAnimatingRow(null), 600);
      }

      setCurrentGuess('');

      if (response.won || response.lost) {
        trackGameComplete(response.won, response.game.guessCount, variant);
        showMessage(response.won ? 'Excellent!' : `The word was ${response.game.targetWord}`);
      }
    } catch (err) {
      setShake(true);
      showMessage(err instanceof Error ? err.message : 'Invalid guess');
      setTimeout(() => setShake(false), 600);
    }
  }, [game, currentGuess, hardMode, variant, showMessage, updateKeyboardFromResult]);

  const handleKey = useCallback(
    (key: string) => {
      if (!game || game.status !== 'in_progress') return;

      if (key === 'ENTER') {
        void handleSubmit();
        return;
      }
      if (key === 'BACK' || key === 'Backspace') {
        setCurrentGuess((g) => g.slice(0, -1));
        return;
      }
      if (/^[A-Z]$/.test(key) && currentGuess.length < WORD_LENGTH) {
        setCurrentGuess((g) => g + key);
      }
    },
    [game, currentGuess, handleSubmit]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter') handleKey('ENTER');
      else if (e.key === 'Backspace') handleKey('BACK');
      else if (/^[a-zA-Z]$/.test(e.key)) handleKey(e.key.toUpperCase());
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKey]);

  const toggleHardMode = async () => {
    if (!game || game.guessCount > 0) {
      showMessage('Hard mode can only be changed before your first guess');
      return;
    }
    const next = !hardMode;
    try {
      const { game: updated } = await updateSettings(next);
      setHardMode(next);
      setGame(updated);
    } catch (err) {
      showMessage(err instanceof Error ? err.message : 'Failed to update settings');
    }
  };

  const toggleColorblind = () => {
    const next = !colorblind;
    setColorblind(next);
    setColorblindMode(next);
  };

  if (loading) {
    return (
      <div className="app loading" role="status" aria-live="polite">
        Loading today&apos;s puzzle…
      </div>
    );
  }

  const board = buildBoard(game?.guesses ?? [], results);
  const activeRow = game?.guessCount ?? 0;

  if (activeRow < MAX_GUESSES && game?.status === 'in_progress') {
    currentGuess.split('').forEach((letter, i) => {
      board[activeRow][i] = { letter, result: 'empty', revealed: false };
    });
  }

  return (
    <div
      className={`app ${colorblind ? 'colorblind' : ''} variant-${variant}`}
      data-variant={variant}
    >
      <Header
        streak={streak}
        hardMode={hardMode}
        colorblind={colorblind}
        variant={variant}
        onToggleHardMode={() => void toggleHardMode()}
        onToggleColorblind={toggleColorblind}
        onShowStats={() => setShowStats(true)}
      />

      <main id="main-content" aria-label="Wordle game">
        <GameBoard
          board={board}
          activeRow={activeRow}
          shake={shake}
          animatingRow={variant === 'variant' ? animatingRow : null}
        />

        <div className="message" role="alert" aria-live="assertive">
          {message}
        </div>

        <Keyboard
          onKey={handleKey}
          keyStates={keyboardState}
          disabled={game?.status !== 'in_progress'}
        />
      </main>

      {showStats && <StatsDashboard onClose={() => setShowStats(false)} />}
    </div>
  );
}
