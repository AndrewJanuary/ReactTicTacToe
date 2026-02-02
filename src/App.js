import { useState } from "react";

export default function Game() {
      const [xIsNext, setXIsNext] = useState(true);
      const [history, setHistory] = useState([Array(9).fill(null)]);
      const [currentMove, setCurrentMove] = useState(0);
      const currentSquares = history[currentMove];
      const [playerX, setPlayerX] = useState("Player X"); ;
      const [playerO, setPlayerO] = useState("Player O"); ;


      function handlePlay(nextSquares) {
            const nextHistory= [...history.slice(0, currentMove + 1), nextSquares];
            // Creates array of all previous moves plus the new move
            setHistory(nextHistory);
            setCurrentMove(nextHistory.length - 1);
            setXIsNext(!xIsNext);
      }

      function jumpTo(nextMove) {
            setCurrentMove(nextMove);
            //Use modulus to determine whose turn it is
            setXIsNext(nextMove % 2 === 0);
      }

      function handlePlayersSubmit(players) {
            setPlayerO(players.O);
            setPlayerX(players.X);
            console.log("Player names submitted: ", players);
      }

      const moves = history.map((squares, move) => {
            let description;
            if (move > 0) {
                  description = "Go to move #" + move;
            } else {
                  description = "Go to game start";
            }
            return (
                  <li key={move}>
                        <button onClick={() => jumpTo(move)}>{description}</button>
                  </li>
            );
      });

      return (
            <div className="game">
                 
                  <div className="game-board">
                        <Board xIsNext={xIsNext} squares={currentSquares} onPlay={handlePlay} playerX={playerX} playerO={playerO}  />
                  </div>
                  <div className="game-info" style={{ marginRight: '50px' }}>
                        <ol>{moves}</ol>
                  </div>
                   <div className="player-input">
                        <PlayerInput players={{X: playerX, O: playerO}} onPlayerNameSubmit={handlePlayersSubmit} />
                  </div>
            </div>
      )
}

export function Square({ value, onSquareClick }) {
      return (<button className="square" data-testid="square" aria-label='square' onClick={onSquareClick}>{value} </button>
      );
}

export function PlayerInput({ players, onPlayerNameSubmit }) {
      const [isEditing, setIsEditing] = useState(false);
      const [playerX, setPlayerX] = useState("Player X"); ;
      const [playerO, setPlayerO] = useState("Player O"); ;

       console.log("Player names submitted: ", {playerX}, {playerO});

      function handleSubmit() {
            onPlayerNameSubmit({ X: playerX, O: playerO });
      }

      return (
            <>
            <form onSubmit={e => { e.preventDefault(); setIsEditing(!isEditing); }}>
            <div>
                  <label>
                         X :
                        {isEditing ? (
                              <input type="text" value={playerX} onChange={e => setPlayerX(e.target.value)} />
                        ) : (
                              <span>{playerX}</span>
                        )}
                       
                  </label>
            </div>
             <div>
                  <label>
                         O : 
                        {isEditing ? (
                              <input type="text" value={playerO} onChange={e => setPlayerO(e.target.value)} />
                        ) : (
                              <span>{playerO}</span>
                        )}
                  </label>
                  
            </div>
              <button type="submit" onClick={() => handleSubmit()}> {isEditing ? 'Save ' : 'Edit '}Player Names</button>
            </form>
            </>         
      );      
}

export function Board({ xIsNext, squares, onPlay, playerX, playerO }) {
      const winner = calculateWinner(squares);
      let status;
      if (winner) {
            if (winner === 'X') {
                  status = "Winner: X - " + playerX;
            } else {
                  status = "Winner: O - " + playerO;
            }
      } else {
            status = "Next player: " + (xIsNext ? "X - " + playerX : "O - " + playerO);
      }

      // This function handles a click on a square
      // For now, it alternates between placing 'X' and 'O' in the clicked square
      // This is an inner function which has access to the Board's state via closures
      function handleClick(i) {

            if (squares[i] || calculateWinner(squares)) {
                  return;
            }

            const nextSquares = squares.slice();

            if (xIsNext) {
                  nextSquares[i] = 'X';
            } else {
                  nextSquares[i] = 'O';
            }

            onPlay(nextSquares);
            console.log("Square " + i + " clicked.");

      }

      return (
            <>
                  <div className="status">{status}</div>
                  <div className="board-row" data-testid="board-row" aria-label='board-row'>
                        {/* Replaces with arrow function to enable calling of handleClick after user actually clicks */}
                        <Square value={squares[0]} onSquareClick={() => handleClick(0)} />
                        <Square value={squares[1]} onSquareClick={() => handleClick(1)} />
                        <Square value={squares[2]} onSquareClick={() => handleClick(2)} />
                  </div>

                  <div className="board-row" data-testid="board-row" aria-label='board-row'>
                        <Square value={squares[3]} onSquareClick={() => handleClick(3)} />
                        <Square value={squares[4]} onSquareClick={() => handleClick(4)} />
                        <Square value={squares[5]} onSquareClick={() => handleClick(5)} />
                  </div>

                  <div className="board-row" data-testid="board-row" aria-label='board-row'>
                        <Square value={squares[6]} onSquareClick={() => handleClick(6)} />
                        <Square value={squares[7]} onSquareClick={() => handleClick(7)} />
                        <Square value={squares[8]} onSquareClick={() => handleClick(8)} />
                  </div>
            </>
      );
}

function calculateWinner(squares) {
      const lines = [
            [0, 1, 2],
            [3, 4, 5],
            [6, 7, 8],
            [0, 3, 6],
            [1, 4, 7],
            [2, 5, 8],
            [0, 4, 8],
            [2, 4, 6],
      ];
      for (let i = 0; i < lines.length; i++) {
            const [a, b, c] = lines[i];
            if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
                  return squares[a];
            }
      }
      return null;
}

