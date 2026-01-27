import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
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
});

describe('Square Component', () => {
  describe('Rendering', () => {
    it('renders a button element', () => {
        render(<Square value="X" onSquareClick={() => {}} />);
        
        screen.debug();

        const buttonElement = screen.getByRole('button');
        
        expect(buttonElement).toBeInTheDocument();
        expect(buttonElement).toHaveClass('square');
        expect(buttonElement).toHaveTextContent('X');
    });
  });
});