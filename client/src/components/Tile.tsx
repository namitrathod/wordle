import type { LetterResult } from '../lib/api';

interface TileProps {
  letter: string;
  result: LetterResult;
  revealed: boolean;
  animate: boolean;
  delay: number;
  isActive: boolean;
  ariaLabel: string;
}

export function Tile({ letter, result, revealed, animate, delay, isActive, ariaLabel }: TileProps) {
  const classes = [
    'tile',
    revealed ? `tile-${result}` : '',
    animate && revealed ? 'tile-flip' : '',
    isActive && letter ? 'tile-filled' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={classes}
      role="gridcell"
      aria-label={ariaLabel}
      style={animate && revealed ? { animationDelay: `${delay}ms` } : undefined}
    >
      <div className="tile-inner">
        <div className="tile-front">{letter}</div>
        <div className="tile-back">{letter}</div>
      </div>
    </div>
  );
}
