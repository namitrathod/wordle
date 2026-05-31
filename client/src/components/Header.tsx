import type { AbVariant, Streak } from '../lib/api';

interface HeaderProps {
  streak: Streak | null;
  hardMode: boolean;
  colorblind: boolean;
  variant: AbVariant;
  onToggleHardMode: () => void;
  onToggleColorblind: () => void;
  onShowStats: () => void;
}

export function Header({
  streak,
  hardMode,
  colorblind,
  variant,
  onToggleHardMode,
  onToggleColorblind,
  onShowStats,
}: HeaderProps) {
  return (
    <header className="header">
      <div className="header-left">
        <button
          type="button"
          className="icon-btn"
          onClick={onShowStats}
          aria-label="View A/B experiment stats"
        >
          📊
        </button>
      </div>

      <h1 className="title">Wordle</h1>

      <div className="header-right">
        {streak && (
          <span className="streak-badge" aria-label={`Current streak: ${streak.current_streak} days`}>
            🔥 {streak.current_streak}
          </span>
        )}
        <button
          type="button"
          className={`toggle-btn ${hardMode ? 'active' : ''}`}
          onClick={onToggleHardMode}
          aria-pressed={hardMode}
          aria-label="Toggle hard mode"
        >
          Hard
        </button>
        <button
          type="button"
          className={`toggle-btn ${colorblind ? 'active' : ''}`}
          onClick={onToggleColorblind}
          aria-pressed={colorblind}
          aria-label="Toggle colorblind mode"
        >
          CB
        </button>
        <span className="variant-badge" title="A/B test variant" aria-label={`Experiment variant: ${variant}`}>
          {variant === 'variant' ? '✨' : '◻'}
        </span>
      </div>
    </header>
  );
}
