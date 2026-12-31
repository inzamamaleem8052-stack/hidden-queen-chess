import React, { useState } from 'react'

export const SecretSelection: React.FC = () => {
  const [whiteSelection, setWhiteSelection] = useState<'pawn' | 'knight' | 'bishop' | 'rook'>('knight')
  const [blackSelection, setBlackSelection] = useState<'pawn' | 'knight' | 'bishop' | 'rook'>('knight')

  const confirmSelections = () => {
    // Selections confirmed, start the game
    window.alert('Game starting! Your hidden piece is selected.')
  }

  return (
    <section className="secret-selection">
      <div className="container">
        <h2>Secret Piece Selection</h2>

        <div className="selection-summary">
          <div className="selection-item">
            <span>White's hidden piece:</span>
            <span
              style={{
                border: '1px solid #6b6375',
                padding: '2px 8px',
                borderRadius: '4px',
                marginLeft: '12px',
              }}
            >
              {whiteSelection}
            </span>
          </div>
          <div className="selection-item">
            <span>Black's hidden piece:</span>
            <span
              style={{
                border: '1px solid #6b6375',
                padding: '2px 8px',
                borderRadius: '4px',
                marginLeft: '12px',
              }}
            >
              {blackSelection}
            </span>
          </div>
        </div>

        <div className="selection-options">
          <h3>White's Selection</h3>
          <button
            className="piece-option"
            onClick={() => setWhiteSelection('pawn')}
            aria-label="Select pawn as white's hidden piece"
          >
            Pawn
          </button>
          <button
            className="piece-option"
            onClick={() => setWhiteSelection('knight')}
            aria-label="Select knight as white's hidden piece"
          >
            Knight
          </button>
          <button
            className="piece-option"
            onClick={() => setWhiteSelection('bishop')}
            aria-label="Select bishop as white's hidden piece"
          >
            Bishop
          </button>
          <button
            className="piece-option"
            onClick={() => setWhiteSelection('rook')}
            aria-label="Select rook as white's hidden piece"
          >
            Rook
          </button>
        </div>

        <div className="selection-options">
          <h3>Black's Selection</h3>
          <button
            className="piece-option"
            onClick={() => setBlackSelection('pawn')}
            aria-label="Select pawn as black's hidden piece"
          >
            Pawn
          </button>
          <button
            className="piece-option"
            onClick={() => setBlackSelection('knight')}
            aria-label="Select knight as black's hidden piece"
          >
            Knight
          </button>
          <button
            className="piece-option"
            onClick={() => setBlackSelection('bishop')}
            aria-label="Select bishop as black's hidden piece"
          >
            Bishop
          </button>
          <button
            className="piece-option"
            onClick={() => setBlackSelection('rook')}
            aria-label="Select rook as black's hidden piece"
          >
            Rook
          </button>
        </div>

        <button
          className="confirm-button"
          onClick={confirmSelections}
          disabled={whiteSelection === 'knight' && blackSelection === 'knight'}
          aria-label="Confirm selections and start game"
        >
          {whiteSelection !== 'knight' || blackSelection !== 'knight'
            ? 'Selections Confirmed'
            : 'Confirm Selections'}
        </button>

        <p className="privacy-note">
          Your selections are hidden from your opponent.
          Genuine protection against technical inspection requires
          server-controlled online multiplayer.
        </p>
      </div>
    </section>
  )
}