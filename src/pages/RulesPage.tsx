import React from 'react'

export const RulesPage: React.FC = () => {
  return (
    <section className="rules-page">
      <div className="container">
        <h2>Hidden Queen Chess Rules</h2>

        <nav className="rules-nav">
          <button className="nav-button" onClick={() => window.history.back()}>
            ← Back to Home
          </button>
        </nav>

        <section className="general-rules">
          <h3>General Rules</h3>
          <p>
            Hidden Queen Chess follows standard chess rules with the following
            modifications regarding secret queen abilities.
          </p>
        </section>

        <section className="selection-rules">
          <h3>Secret Selection</h3>
          <ul>
            <li>
              Before the game begins, White secretly selects one of their pieces
              (excluding the king and original queen).
            </li>
            <li>
              Black similarly selects one of their pieces (excluding king and
              original queen).
            </li>
            <li>
              The selection is permanent for the match and hidden from the
              opponent.
            </li>
            <li>
              Each player must select exactly one piece.
            </li>
          </ul>
        </section>

        <section className="ability-rules">
          <h3>Special Abilities</h3>
          <ul>
            <li>
              The selected piece gains queen movement in addition to its
              original movement abilities.
            </li>
            <li>
              It retains its original piece identity and appearance.
            </li>
            <li>
              The original queen remains completely normal with no hidden
              abilities.
            </li>
            <li>
              All other pieces follow standard chess movement rules.
            </li>
          </ul>
        </section>

        <section className="revelation-rules">
          <h3>Identity Revelation</h3>
          <p>
            The secret identity is revealed under the following conditions:
          </p>
          <ul>
            <li>
              If the selected piece makes a move that is impossible for its
              original piece type but legal using queen movement, its secret
              identity is revealed.
            </li>
            <li>
              If the selected piece makes a move that is legal using both its
              original movement AND queen movement, its identity remains hidden.
            </li>
            <li>
              Once revealed, the piece retains its queen abilities for the
              rest of the game.
            </li>
            <li>
              An appropriate notification is shown when identity is revealed.
            </li>
          </ul>
        </section>

        <section className="pawn-rules">
          <h3>Pawn Rules</h3>
          <ul>
            <li>
              A secret pawn reaching the final rank retains its pawn appearance
              and hidden queen abilities. It does not undergo normal promotion.
            </li>
            <li>
              Ordinary pawns use normal chess promotion rules.
            </li>
            <li>
              A secret pawn making an otherwise illegal-for-a-pawn move (e.g.,
              moving straight like a queen) reveals its identity.
            </li>
          </ul>
        </section>

        <section className="standard-rules">
          <h3>Standard Chess Rules</h3>
          <p>
            All standard chess rules apply unless modified above, including:
          </p>
          <ul>
            <li>Check and checkmate</li>
            <li>Stalemate</li>
            <li>Castling</li>
            <li>En passant</li>
            <li>Normal pawn promotion (for non-secret pawns)</li>
            <li>Captures and pins</li>
            <li>King safety and discovered attacks</li>
          </ul>
        </section>

        <footer className="rules-footer">
          <p>
            {'{'}{'}'}{' '}
            <a href="#" style={{ color: '#AA3BFF', textDecoration: 'none' }}>
              Home
            </a>{' '}
            {'{'}{'}'}{' '}
          </p>
        </footer>
      </div>
    </section>
  )
}