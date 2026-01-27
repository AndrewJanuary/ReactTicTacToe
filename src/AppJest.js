/**
 * Jest-based Unit Tests for Board and Square Components
 * 
 * This test suite demonstrates Jest's snapshot testing and shallow testing approach.
 * It focuses on component structure, props, and state management at a unit level.
 */

import { Square, default as Board } from './App';
import React from 'react';
import renderer from 'react-test-renderer';

describe('Square Component - Jest Approach', () => {
  describe('Rendering', () => {
    test('renders a button element', () => {
      const tree = renderer
        .create(<Square value="X" onSquareClick={() => {}} />)
        .toJSON();
      expect(tree.type).toBe('button');
    });

    test('applies correct CSS class', () => {
      const tree = renderer
        .create(<Square value="O" onSquareClick={() => {}} />)
        .toJSON();
      expect(tree.props.className).toBe('square');
    });

    test('snapshot matches for empty square', () => {
      const tree = renderer
        .create(<Square value={null} onSquareClick={() => {}} />)
        .toJSON();
      expect(tree).toMatchSnapshot();
    });

    test('snapshot matches for X value', () => {
      const tree = renderer
        .create(<Square value="X" onSquareClick={() => {}} />)
        .toJSON();
      expect(tree).toMatchSnapshot();
    });

    test('snapshot matches for O value', () => {
      const tree = renderer
        .create(<Square value="O" onSquareClick={() => {}} />)
        .toJSON();
      expect(tree).toMatchSnapshot();
    });
  });

  describe('Props', () => {
    test('displays value prop correctly', () => {
      const tree = renderer
        .create(<Square value="X" onSquareClick={() => {}} />)
        .toJSON();
      expect(tree.children).toContain('X');
    });

    test('displays null value correctly', () => {
      const tree = renderer
        .create(<Square value={null} onSquareClick={() => {}} />)
        .toJSON();
      expect(tree.children).toContain(null);
    });

    test('accepts onSquareClick prop', () => {
      const mockClick = jest.fn();
      const tree = renderer
        .create(<Square value="X" onSquareClick={mockClick} />)
        .toJSON();
      expect(tree.props.onClick).toBe(mockClick);
    });
  });

  describe('User Interaction', () => {
    test('calls onSquareClick when button is clicked', () => {
      const mockClick = jest.fn();
      const instance = renderer.create(
        <Square value="X" onSquareClick={mockClick} />
      );
      instance.root.findByType('button').props.onClick();
      expect(mockClick).toHaveBeenCalledTimes(1);
    });

    test('multiple clicks trigger callback multiple times', () => {
      const mockClick = jest.fn();
      const instance = renderer.create(
        <Square value="X" onSquareClick={mockClick} />
      );
      const button = instance.root.findByType('button');
      button.props.onClick();
      button.props.onClick();
      button.props.onClick();
      expect(mockClick).toHaveBeenCalledTimes(3);
    });
  });
});

describe('Board Component - Jest Approach', () => {
  describe('Initial Rendering', () => {
    test('renders 3 board row divs', () => {
      const instance = renderer.create(<Board />).root;
      const rows = instance.findAllByType('div').filter(
        (el) => el.props.className === 'board-row'
      );
      expect(rows).toHaveLength(3);
    });

    test('renders 9 Square components', () => {
      const instance = renderer.create(<Board />).root;
      const squares = instance.findAllByType(Square);
      expect(squares).toHaveLength(9);
    });

    test('all squares initially have null value', () => {
      const instance = renderer.create(<Board />).root;
      const squares = instance.findAllByType(Square);
      squares.forEach((square) => {
        expect(square.props.value).toBeNull();
      });
    });

    test('snapshot matches initial board state', () => {
      const tree = renderer.create(<Board />).toJSON();
      expect(tree).toMatchSnapshot();
    });
  });

  describe('State Management', () => {
    test('first click places X in correct square', () => {
      const instance = renderer.create(<Board />);
      const root = instance.root;
      const squares = root.findAllByType(Square);
      
      // Click first square
      squares[0].props.onSquareClick();
      
      // Re-find squares after state update
      const updatedSquares = root.findAllByType(Square);
      expect(updatedSquares[0].props.value).toBe('X');
    });

    test('second click places O in correct square', () => {
      const instance = renderer.create(<Board />);
      const root = instance.root;
      let squares = root.findAllByType(Square);
      
      // First click - X
      squares[0].props.onSquareClick();
      
      squares = root.findAllByType(Square);
      // Second click - O
      squares[1].props.onSquareClick();
      
      squares = root.findAllByType(Square);
      expect(squares[0].props.value).toBe('X');
      expect(squares[1].props.value).toBe('O');
    });

    test('alternates between X and O correctly', () => {
      const instance = renderer.create(<Board />);
      const root = instance.root;
      
      const clickSequence = [0, 1, 2, 3, 4];
      const expected = ['X', 'O', 'X', 'O', 'X'];
      
      clickSequence.forEach((index) => {
        const squares = root.findAllByType(Square);
        squares[index].props.onSquareClick();
      });
      
      const finalSquares = root.findAllByType(Square);
      clickSequence.forEach((index, i) => {
        expect(finalSquares[index].props.value).toBe(expected[i]);
      });
    });

    test('prevents clicking already filled squares', () => {
      const instance = renderer.create(<Board />);
      const root = instance.root;
      let squares = root.findAllByType(Square);
      
      // Click square 0 (places X)
      squares[0].props.onSquareClick();
      
      // Try to click square 0 again (should be ignored)
      squares = root.findAllByType(Square);
      squares[0].props.onSquareClick();
      
      squares = root.findAllByType(Square);
      expect(squares[0].props.value).toBe('X');
      // If we could check the state, it should still be X's turn
    });

    test('maintains state across multiple moves', () => {
      const instance = renderer.create(<Board />);
      const root = instance.root;
      
      const moves = [0, 1, 2, 4, 8];
      const expected = { 0: 'X', 1: 'O', 2: 'X', 4: 'O', 8: 'X' };
      
      moves.forEach((index) => {
        const squares = root.findAllByType(Square);
        squares[index].props.onSquareClick();
      });
      
      const finalSquares = root.findAllByType(Square);
      moves.forEach((index) => {
        expect(finalSquares[index].props.value).toBe(expected[index]);
      });
    });
  });

  describe('Props Passing', () => {
    test('passes correct value prop to each square', () => {
      const instance = renderer.create(<Board />);
      const root = instance.root;
      let squares = root.findAllByType(Square);
      
      squares[0].props.onSquareClick();
      squares = root.findAllByType(Square);
      squares[1].props.onSquareClick();
      
      squares = root.findAllByType(Square);
      expect(squares[0].props.value).toBe('X');
      expect(squares[1].props.value).toBe('O');
      expect(squares[2].props.value).toBeNull();
    });

    test('each square has an onSquareClick handler', () => {
      const instance = renderer.create(<Board />);
      const root = instance.root;
      const squares = root.findAllByType(Square);
      
      squares.forEach((square) => {
        expect(typeof square.props.onSquareClick).toBe('function');
      });
    });
  });

  describe('Edge Cases', () => {
    test('fills all 9 squares in alternating pattern', () => {
      const instance = renderer.create(<Board />);
      const root = instance.root;
      
      // Fill all squares alternating X and O
      for (let i = 0; i < 9; i++) {
        const squares = root.findAllByType(Square);
        if (squares[i].props.value === null) {
          squares[i].props.onSquareClick();
        }
      }
      
      const finalSquares = root.findAllByType(Square);
      // Should have alternating X and O
      expect(finalSquares.filter((s) => s.props.value === 'X')).toHaveLength(5);
      expect(finalSquares.filter((s) => s.props.value === 'O')).toHaveLength(4);
    });

    test('clicking a filled square does not change other squares', () => {
      const instance = renderer.create(<Board />);
      const root = instance.root;
      let squares = root.findAllByType(Square);
      
      squares[0].props.onSquareClick();
      squares[1].props.onSquareClick();
      
      const boardState = root.findAllByType(Square).map((s) => s.props.value);
      
      squares = root.findAllByType(Square);
      squares[0].props.onSquareClick(); // Try to click filled square
      
      const newBoardState = root.findAllByType(Square).map((s) => s.props.value);
      expect(newBoardState).toEqual(boardState);
    });
  });
});
