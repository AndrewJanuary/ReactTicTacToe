import { useState } from "react";

export function Square({ value, onSquareClick }) {
      return ( <button className="square" onClick={onSquareClick}>{value} </button>
);
}

export default function Board() {
      const [squares, setSquares] = useState(Array(9).fill(null));

      // This function handles a click on a square
      // For now, it always sets the first square to 'X'
      // This is an inner function which has access to the Board's state via closures
      function handleClick(i) {
            const nextSquares = squares.slice();
            nextSquares[i] = 'X';
            setSquares(nextSquares);
      }

  return (
    <>
    <div className="board-row">
      {/* passing handleClick function as a prop rather than executing it.
      Note the lack of parentheses and arguments.
      Calling the function would result in invoking it immediately and infinite loop! */}
          <Square value={squares[0]} onSquareClick={handleClick} />
          <Square value={squares[1]} onSquareClick={handleClick} />
          <Square value={squares[2]} onSquareClick={handleClick} />
    </div>

    <div className="board-row">
          <Square value={squares[3]} onSquareClick={handleClick} />
          <Square value={squares[4]} onSquareClick={handleClick} />
          <Square value={squares[5]} onSquareClick={handleClick} />
    </div>

    <div className="board-row">
          <Square value={squares[6]} onSquareClick={handleClick} />
          <Square value={squares[7]} onSquareClick={handleClick} />
          <Square value={squares[8]} onSquareClick={handleClick} />
    </div>
    </>
  );
}

