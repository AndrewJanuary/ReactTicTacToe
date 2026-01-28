import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import { default as Game, Square, Board } from './App';


describe('Game Component', () => {
  describe('Rendering', () => {
    it('renders the game component', () => {
      render(<Game />);
      screen.debug();

      //check that the game board info section is rendered
      expect(screen.getByText('Next player: X')).toBeInTheDocument();

      //check that 9 buttons are rendered
      expect(screen.getAllByRole('button').length).toBe(9);

      // Check that all squares are rendered using getAllByRole first
      // then verify each button has the correct class. 
      // Not recommended in RTL as it tests implementation details rather than user behavior
      const buttons = screen.getAllByRole('button');
      expect(buttons.length).toBe(9);
      buttons.forEach(button => {
        expect(button).toHaveClass('square');
      });

    });
  });

  describe('Game Logic', () => {
    it('alternates between X and O players on click', () => {
      render(<Game />);

      expect(screen.getByText('Next player: X')).toBeInTheDocument();

      const buttons = screen.getAllByRole('button');
      fireEvent.click(buttons[0]); // X plays
      expect(screen.getByText('Next player: O')).toBeInTheDocument();

      fireEvent.click(buttons[1]); // O plays
      expect(screen.getByText('Next player: X')).toBeInTheDocument();
    });

    it('announces winner when X gets three in a row', () => {
      render(<Game />);
      const buttons = screen.getAllByRole('button');

      // X plays at positions 0, 4, 8 (diagonal win)
      fireEvent.click(buttons[0]);
      fireEvent.click(buttons[1]); // O
      fireEvent.click(buttons[4]);
      fireEvent.click(buttons[2]); // O
      fireEvent.click(buttons[8]);

      expect(screen.getByText('Winner: X')).toBeInTheDocument();
    });
  });
});

describe('Board Component', () => {
  describe('Rendering', () => {
    it('renders 9 empty squares as the initial state', () => {
      render(<Board xIsNext={true} squares={Array(9).fill(null)} onPlay={() => {}} />);

        const buttons = screen.getAllByRole('button');
        expect(buttons.length).toBe(9);

        buttons.forEach(button => {
          expect(button).toHaveClass('square');
          expect(button).toHaveTextContent('');
      });
    });
  });
});


describe('Square Component', () => {
  describe('Rendering', () => {
    it('renders a button element with an X value', () => {
      render(<Square value="X" onSquareClick={() => { }} />);

      const buttonElement = screen.getByRole('button');

      expect(buttonElement).toBeInTheDocument();
      expect(buttonElement).toHaveClass('square');
      expect(buttonElement).toHaveTextContent('X');
    });
  });
});