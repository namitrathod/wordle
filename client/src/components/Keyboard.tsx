import { KEYBOARD_ROWS, type LetterResult } from '../lib/api';

interface KeyboardProps {
  onKey: (key: string) => void;
  keyStates: Record<string, LetterResult>;
  disabled: boolean;
}

export function Keyboard({ onKey, keyStates, disabled }: KeyboardProps) {
  return (
    <div className="keyboard" role="group" aria-label="On-screen keyboard">
      {KEYBOARD_ROWS.map((row, rowIndex) => (
        <div key={rowIndex} className="keyboard-row">
          {row.map((key) => {
            const state = keyStates[key] ?? 'empty';
            const isWide = key === 'ENTER' || key === 'BACK';
            const label = key === 'BACK' ? '⌫' : key;

            return (
              <button
                key={key}
                type="button"
                className={`key ${state !== 'empty' ? `key-${state}` : ''} ${isWide ? 'key-wide' : ''}`}
                onClick={() => onKey(key)}
                disabled={disabled}
                aria-label={
                  key === 'ENTER'
                    ? 'Submit guess'
                    : key === 'BACK'
                      ? 'Backspace'
                      : `Letter ${key}${state !== 'empty' ? `, ${state}` : ''}`
                }
              >
                {label}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
