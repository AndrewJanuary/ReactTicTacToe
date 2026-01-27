import React from 'react'; 
import { Square, default as Board } from './App';
import { render } from '@testing-library/react';


describe('Square Component - React Testing Library Approach', () => {
  describe('Rendering', () => {
    it('renders a button element', () => {
        render(<Square value="X" onSquareClick={() => {}} />);
    });
});
});