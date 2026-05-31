import type { TileState } from '../App';
import { Tile } from './Tile';

interface GameBoardProps {
  board: TileState[][];
  activeRow: number;
  shake: boolean;
  animatingRow: number | null;
}

export function GameBoard({ board, activeRow, shake, animatingRow }: GameBoardProps) {
  return (
    <div
      className="board"
      role="grid"
      aria-label="Game board"
      aria-rowcount={6}
      aria-colcount={5}
    >
      {board.map((row, rowIndex) => (
        <div
          key={rowIndex}
          className={`board-row ${shake && rowIndex === activeRow ? 'shake' : ''} ${
            animatingRow === rowIndex ? 'flip-row' : ''
          }`}
          role="row"
          aria-rowindex={rowIndex + 1}
        >
          {row.map((tile, colIndex) => (
            <Tile
              key={colIndex}
              letter={tile.letter}
              result={tile.result}
              revealed={tile.revealed}
              animate={animatingRow === rowIndex}
              delay={colIndex * 100}
              isActive={rowIndex === activeRow && !tile.revealed}
              ariaLabel={
                tile.revealed
                  ? `${tile.letter}, ${tile.result === 'correct' ? 'correct' : tile.result === 'present' ? 'present' : 'absent'}`
                  : tile.letter
                    ? `${tile.letter}, not yet submitted`
                    : 'Empty cell'
              }
            />
          ))}
        </div>
      ))}
    </div>
  );
}
