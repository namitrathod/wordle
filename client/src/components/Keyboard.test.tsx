import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Keyboard } from '../components/Keyboard';

describe('Keyboard', () => {
  it('renders all letter keys and handles clicks', () => {
    const onKey = vi.fn();
    render(<Keyboard onKey={onKey} keyStates={{}} disabled={false} />);

    fireEvent.click(screen.getByLabelText('Letter A'));
    expect(onKey).toHaveBeenCalledWith('A');

    fireEvent.click(screen.getByLabelText('Submit guess'));
    expect(onKey).toHaveBeenCalledWith('ENTER');
  });

  it('disables keys when game is over', () => {
    render(<Keyboard onKey={vi.fn()} keyStates={{}} disabled={true} />);
    expect(screen.getByLabelText('Letter A')).toBeDisabled();
  });

  it('shows key state styling for evaluated letters', () => {
    render(
      <Keyboard
        onKey={vi.fn()}
        keyStates={{ A: 'correct', R: 'present', Z: 'absent' }}
        disabled={false}
      />
    );
    expect(screen.getByLabelText('Letter A, correct')).toHaveClass('key-correct');
    expect(screen.getByLabelText('Letter R, present')).toHaveClass('key-present');
    expect(screen.getByLabelText('Letter Z, absent')).toHaveClass('key-absent');
  });
});
