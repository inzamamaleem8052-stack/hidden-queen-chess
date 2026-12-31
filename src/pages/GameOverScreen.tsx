import React from 'react'

export const GameOverScreen: React.FC<{
  winner: 'white' | 'black' | null
  reason: 'checkmate' | 'stalemate' | 'draw' | 'resigned'
  onNewGame: () => void
}> = ({ winner, reason, onNewGame }) => {
  const resultText = {
    checkmate: winner === 'white' ? 'White wins by checkmate!' : 'Black wins by checkmate!',
    stalemate: 'Stalemate! The game is a draw.',
    draw: 'The game is a draw.',
    resigned: winner === 'white' ? 'Black wins by resignation.' : 'White wins by resignation.'
  }[reason]

  const winnerTitle = {
    checkmate: winner === 'white' ? 'White Wins!' : 'Black Wins!',
    stalemate: 'Draw',
    draw: 'Draw',
    resigned: winner === 'white' ? 'White Wins!' : 'Black Wins!'
  }[reason]

  return (
    <section className="game-over-screen">
      <div className="container">
        <h2>Game Over</h2>
        <div className="result">
          <h1>{resultText}</h1>
          <p>{winnerTitle}</p>
        </div>

        <div className="game-summary">
          <h3>Final Position</h3>
          <p>Use the button below to start a new game.</p>
        </div>

        <div className="actions">
          <button
            className="new-game-button"
            onClick={onNewGame}
            aria-label="Start a new game of Hidden Queen Chess"
          >
            New Game
          </button>
          <button
            className="rules-button"
            onClick={() => window.history.back()}
            aria-label="Go back to rules"
          >
            Rules
          </button>
        </div>
      </div>
    </section>
  )
}