/**
 * React Testing Library-based Component Tests for Board and Square Components
 * 
 * This test suite demonstrates React Testing Library's user-centric approach.
 * It focuses on how users interact with components and what they see, rather than
 * implementation details like state or props.
 */

import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Square, default as Board } from './App';

describe('Square Component - React Testing Library Approach', () => {
  describe('Rendering', () => {
    test('renders a button with square class', () => {
      render(<Square value="X" onSquareClick={() => {}} />);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('square');
    });

    test('displays empty button when value is null', () => {
      render(<Square value={null} onSquareClick={() => {}} />);
      const button = screen.getByRole('button');
      expect(button).toBeEmptyDOMElement();
    });

    test('displays X when value prop is X', () => {
      render(<Square value="X" onSquareClick={() => {}} />);
      expect(screen.getByRole('button')).toHaveTextContent('X');
    });

    test('displays O when value prop is O', () => {
      render(<Square value="O" onSquareClick={() => {}} />);
      expect(screen.getByRole('button')).toHaveTextContent('O');
    });

    test('renders correctly with different values', () => {
      const { rerender } = render(
        <Square value={null} onSquareClick={() => {}} />
      );
      expect(screen.getByRole('button')).toBeEmptyDOMElement();

      rerender(<Square value="X" onSquareClick={() => {}} />);
      expect(screen.getByRole('button')).toHaveTextContent('X');

      rerender(<Square value="O" onSquareClick={() => {}} />);
      expect(screen.getByRole('button')).toHaveTextContent('O');
    });
  });

  describe('User Interaction', () => {
    test('calls callback when clicked', async () => {
      const handleClick = jest.fn();
      render(<Square value="X" onSquareClick={handleClick} />);
      
      const button = screen.getByRole('button');
      await userEvent.click(button);
      
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    test('calls callback multiple times on multiple clicks', async () => {
      const handleClick = jest.fn();
      render(<Square value="X" onSquareClick={handleClick} />);
      
      const button = screen.getByRole('button');
      await userEvent.click(button);
      await userEvent.click(button);
      await userEvent.click(button);
      
      expect(handleClick).toHaveBeenCalledTimes(3);
    });

    test('button is keyboard accessible', async () => {
      const handleClick = jest.fn();
      render(<Square value="X" onSquareClick={handleClick} />);
      
      const button = screen.getByRole('button');
      button.focus();
      await userEvent.keyboard('{Enter}');
      
      expect(handleClick).toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    test('button is accessible via role query', () => {
      render(<Square value="X" onSquareClick={() => {}} />);
      expect(screen.getByRole('button')).toBeInTheDocument();
    });

    test('displays content that screen readers can read', () => {
      render(<Square value="X" onSquareClick={() => {}} />);
      const button = screen.getByRole('button', { name: /X/i });
      expect(button).toBeInTheDocument();
    });
  });
});

describe('Board Component - React Testing Library Approach', () => {
  describe('Initial Rendering', () => {
    test('renders the game board', () => {
      render(<Board />);
      const buttons = screen.getAllByRole('button');
      expect(buttons).toHaveLength(9);
    });

    test('all squares are initially empty', () => {
      render(<Board />);
      const buttons = screen.getAllByRole('button');
      buttons.forEach((button) => {
        expect(button).toBeEmptyDOMElement();
      });
    });

    test('all buttons have square class', () => {
      render(<Board />);
      const buttons = screen.getAllByRole('button');
      buttons.forEach((button) => {
        expect(button).toHaveClass('square');
      });
    });

    test('buttons are organized in rows', () => {
      render(<Board />);
      const rows = document.querySelectorAll('.board-row');
      expect(rows).toHaveLength(3);
      rows.forEach((row) => {
        expect(row.querySelectorAll('button')).toHaveLength(3);
      });
    });
  });

  describe('Game Play - Single Moves', () => {
    test('first click places X in clicked square', async () => {
      render(<Board />);
      const buttons = screen.getAllByRole('button');
      
      await userEvent.click(buttons[0]);
      
      expect(buttons[0]).toHaveTextContent('X');
    });

    test('second click places O in different square', async () => {
      render(<Board />);
      const buttons = screen.getAllByRole('button');
      
      await userEvent.click(buttons[0]);
      await userEvent.click(buttons[1]);
      
      expect(buttons[0]).toHaveTextContent('X');
      expect(buttons[1]).toHaveTextContent('O');
    });

    test('can click any empty square', async () => {
      render(<Board />);
      const buttons = screen.getAllByRole('button');
      
      await userEvent.click(buttons[4]); // center
      
      expect(buttons[4]).toHaveTextContent('X');
      expect(buttons[0]).toBeEmptyDOMElement();
    });
  });

  describe('Game Play - Turn Alternation', () => {
    test('X and O alternate correctly', async () => {
      render(<Board />);
      const buttons = screen.getAllByRole('button');
      
      await userEvent.click(buttons[0]); // X
      await userEvent.click(buttons[1]); // O
      await userEvent.click(buttons[2]); // X
      await userEvent.click(buttons[3]); // O
      
      expect(buttons[0]).toHaveTextContent('X');
      expect(buttons[1]).toHaveTextContent('O');
      expect(buttons[2]).toHaveTextContent('X');
      expect(buttons[3]).toHaveTextContent('O');
    });

    test('maintains correct turn order throughout game', async () => {
      render(<Board />);
      const buttons = screen.getAllByRole('button');
      const expectedSequence = ['X', 'O', 'X', 'O', 'X'];
      
      for (let i = 0; i < 5; i++) {
        await userEvent.click(buttons[i]);
      }
      
      expectedSequence.forEach((value, index) => {
        expect(buttons[index]).toHaveTextContent(value);
      });
    });
  });

  describe('Game Play - Blocking Filled Squares', () => {
    test('cannot click an already filled square', async () => {
      render(<Board />);
      const buttons = screen.getAllByRole('button');
      
      // Fill square 0 with X
      await userEvent.click(buttons[0]);
      expect(buttons[0]).toHaveTextContent('X');
      
      // Try to click square 0 again
      await userEvent.click(buttons[0]);
      
      // Should still be X (unchanged)
      expect(buttons[0]).toHaveTextContent('X');
    });

    test('filled square remains filled after attempting to re-click', async () => {
      render(<Board />);
      const buttons = screen.getAllByRole('button');
      
      await userEvent.click(buttons[0]); // X
      const firstClickText = buttons[0].textContent;
      
      await userEvent.click(buttons[0]); // Try again
      
      expect(buttons[0]).toHaveTextContent(firstClickText);
    });

    test('other squares unaffected when attempting to re-click filled square', async () => {
      render(<Board />);
      const buttons = screen.getAllByRole('button');
      
      await userEvent.click(buttons[0]); // X
      await userEvent.click(buttons[1]); // O
      
      const square0Value = buttons[0].textContent;
      const square1Value = buttons[1].textContent;
      
      // Try to re-click square 0
      await userEvent.click(buttons[0]);
      
      // Both should be unchanged
      expect(buttons[0]).toHaveTextContent(square0Value);
      expect(buttons[1]).toHaveTextContent(square1Value);
    });
  });

  describe('Complex Game Scenarios', () => {
    test('can play a complete game filling all squares', async () => {
      render(<Board />);
      const buttons = screen.getAllByRole('button');
      const moveSequence = [0, 1, 2, 3, 4, 5, 6, 7, 8];
      const expectedValues = ['X', 'O', 'X', 'O', 'X', 'O', 'X', 'O', 'X'];
      
      for (let i = 0; i < moveSequence.length; i++) {
        await userEvent.click(buttons[moveSequence[i]]);
      }
      
      expectedValues.forEach((value, index) => {
        expect(buttons[moveSequence[index]]).toHaveTextContent(value);
      });
    });

    test('can play game with non-sequential moves', async () => {
      render(<Board />);
      const buttons = screen.getAllByRole('button');
      const moves = [4, 0, 8, 2]; // center, corner, opposite corner, edge
      const expectedPattern = [
        { index: 4, value: 'X' },
        { index: 0, value: 'O' },
        { index: 8, value: 'X' },
        { index: 2, value: 'O' },
      ];
      
      for (const move of moves) {
        await userEvent.click(buttons[move]);
      }
      
      expectedPattern.forEach(({ index, value }) => {
        expect(buttons[index]).toHaveTextContent(value);
      });
    });

    test('game state persists after invalid move attempt', async () => {
      render(<Board />);
      const buttons = screen.getAllByRole('button');
      
      // Make valid moves
      await userEvent.click(buttons[0]); // X at 0
      await userEvent.click(buttons[1]); // O at 1
      
      const stateAfterValidMoves = buttons.map((b) => b.textContent);
      
      // Try invalid moves
      await userEvent.click(buttons[0]); // Try 0 again
      await userEvent.click(buttons[1]); // Try 1 again
      
      const stateAfterInvalidMoves = buttons.map((b) => b.textContent);
      
      expect(stateAfterInvalidMoves).toEqual(stateAfterValidMoves);
    });
  });

  describe('User Experience', () => {
    test('user can click buttons in any order', async () => {
      render(<Board />);
      const buttons = screen.getAllByRole('button');
      
      // Deliberately click in random order
      const clickOrder = [8, 0, 4, 2, 6];
      for (const index of clickOrder) {
        await userEvent.click(buttons[index]);
      }
      
      // Verify pattern matches expected alternation
      expect(buttons[8]).toHaveTextContent('X');
      expect(buttons[0]).toHaveTextContent('O');
      expect(buttons[4]).toHaveTextContent('X');
      expect(buttons[2]).toHaveTextContent('O');
      expect(buttons[6]).toHaveTextContent('X');
    });

    test('all empty squares remain clickable', async () => {
      render(<Board />);
      const buttons = screen.getAllByRole('button');
      
      // Fill some squares
      await userEvent.click(buttons[0]);
      await userEvent.click(buttons[1]);
      
      // Verify empty squares are still clickable
      const emptyButtons = buttons.filter((b) => b.textContent === '');
      expect(emptyButtons.length).toBeGreaterThan(0);
      
      await userEvent.click(emptyButtons[0]);
      expect(emptyButtons[0]).toHaveTextContent('X');
    });

    test('no visual feedback lag when clicking', async () => {
      render(<Board />);
      const button = screen.getAllByRole('button')[0];
      
      await userEvent.click(button);
      
      // Verify the click was immediately processed
      expect(button).toHaveTextContent('X');
    });
  });

  describe('Accessibility', () => {
    test('all squares are accessible via keyboard', async () => {
      render(<Board />);
      const buttons = screen.getAllByRole('button');
      
      for (const button of buttons.slice(0, 3)) {
        button.focus();
        await userEvent.keyboard('{Enter}');
      }
      
      expect(buttons[0]).toHaveTextContent('X');
      expect(buttons[1]).toHaveTextContent('O');
      expect(buttons[2]).toHaveTextContent('X');
    });

    test('buttons are distinguishable by screen readers', () => {
      const { container } = render(<Board />);
      
      // Verify buttons have proper structure
      const buttons = container.querySelectorAll('button.square');
      expect(buttons.length).toBe(9);
      
      // Each button should be a proper button element
      buttons.forEach((button) => {
        expect(button.tagName).toBe('BUTTON');
      });
    });
  });
});
