import React from 'react'

export const GamePage: React.FC = () => {
  return (
    <section className="game-page">
      <div className="container">
        <h2>Hidden Queen Chess Game</h2>

        <div className="game-info">
          <div className="turn-indicator">
            <span>White's Turn</span>
          </div>
          <div className="reveal-status">
            {/* Will show if pieces have been revealed */}
          </div>
        </div>

        <div className="chessboard-area">
          {/* Chessboard will be rendered here */}
          <div className="placeholder-board">
            <p>Chessboard will appear here</p>
          </div>
        </div>

        <div className="game-controls">
          <button className="control-button" aria-label="Undo move">
            Undo
          </button>
          <button className="control-button" aria-label="Restart game">
            Restart
          </button>
          <button className="control-button" aria-label="Resign game">
            Resign
          </button>
        </div>

        <div className="captured-pieces">
          <h3>Captured Pieces</h3>
          <div className="captured-white">
            <span>White</span>
          </div>
          <div className="captured-black">
            <span>Black</span>
          </div>
        </div>

        <div className="move-history">
          <h3>Move History</h3>
          <p>Moves will appear here</p>
        </div>
      </div>
    </section>
  )
}