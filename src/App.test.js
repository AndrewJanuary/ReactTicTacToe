import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { default as Game, Square, Board } from './App';


describe('Game Component', () => {
  describe('Rendering', () => {
    it('renders the game component', () => {
      // render(<Game value={true} onPlay={() => {}}  />);
        render(<Game value={true} />);
      screen.debug();  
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