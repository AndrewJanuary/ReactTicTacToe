import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { Square, default as Board } from './App';


describe('Square Component - React Testing Library Approach', () => {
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
