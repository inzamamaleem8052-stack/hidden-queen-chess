import React from 'react'

export const HomePage: React.FC = () => {
  return (
    <section className="home-page">
      <div className="hero">
        <h1>Hidden Queen Chess</h1>
        <p>
          A game of secret identities and unexpected moves. Each player secretly
          selects one piece to gain queen-like abilities. Can you discover your
          opponent's hidden queen before it's too late?
        </p>
        <button
          className="cta-button"
          onClick={() => window.alert('Starting game...')}
          aria-label="Start a new game of Hidden Queen Chess"
        >
          Play Now
        </button>
      </div>

      <section className="how-it-works">
        <h2>How It Works</h2>
        <ol>
          <li>
            White selects one eligible piece (not the king or queen).
          </li>
          <li>
            Black selects one eligible piece (not the king or queen).
          </li>
          <li>
            Your selection is hidden from your opponent.
          </li>
          <li>
            The selected piece gains queen movement abilities.
          </li>
          <li>
            Identity is revealed when the piece makes a move its original
            type couldn't make.
          </li>
          <li>
            Play chess with secret queen abilities!
          </li>
        </ol>
      </section>

      <section className="special-rules">
        <h2>Special Rules</h2>
        <ul>
          <li>
            <strong>Secret Selection:</strong> Each player chooses one piece
            secretly before the game begins.
          </li>
          <li>
            <strong>Hidden Abilities:</strong> The selected piece retains its
            original movement and gains queen movement.
          </li>
          <li>
            <strong>Revelation:</strong> Identity is revealed when the piece
            makes a move its original type couldn't legally make (e.g., a
            knight moving diagonally or a pawn moving straight).
          </li>
          <li>
            <strong>Original Queen:</strong> The actual queen remains completely
            normal with no hidden abilities.
          </li>
        </ul>
      </section>

      <footer>
        <p>
          {'{'}{'}'}{' '}
          <a href="#rules" style={{ color: '#AA3BFF', textDecoration: 'none' }}>
            Rules
          </a>{' '}
          {'{'}{'}'}{' '}
          |{' '}
          <a
            style={{
              color: '#AA3BFF',
              textDecoration: 'none',
              marginLeft: '12px',
            }}
            aria-label="Learn more about Hidden Queen Chess rules"
          >
            How It Works
          </a>{' '}
        </p>
      </footer>
    </section>
  )
}