import { useState, useCallback } from 'react'
import Chessboard from './components/Chessboard'
import { createGameEngine, type HiddenPiece, type PieceType, type MoveInfo } from './chess/hq-engine'

type Square = string

type Page = 'home' | 'rules' | 'select-white' | 'handoff' | 'select-black' | 'game' | 'gameover'

interface AppState {
  whiteHiddenPiece: HiddenPiece | null
  blackHiddenPiece: HiddenPiece | null
}


function App() {
  const [currentPage, setCurrentPage] = useState<Page>('home')
  const [state, setState] = useState<AppState>({
    whiteHiddenPiece: null,
    blackHiddenPiece: null,
  })
  const [engine, setEngine] = useState(() => createGameEngine())
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null)
  const [legalMoves, setLegalMoves] = useState<MoveInfo[]>([])
  const [version, setVersion] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [showPromotion, setShowPromotion] = useState<string | null>(null)
  const [pendingMove, setPendingMove] = useState<{ from: Square; to: Square } | null>(null)

  const navigate = useCallback((page: Page) => {
    setCurrentPage(page)
    setSelectedSquare(null)
    setLegalMoves([])
    setShowPromotion(null)
    setPendingMove(null)
  }, [])

  const startNewGame = useCallback(() => {
    const newEngine = createGameEngine()
    setEngine(newEngine)
    setState({ whiteHiddenPiece: null, blackHiddenPiece: null })
    setCurrentPage('select-white')
  }, [])

  const selectPiece = useCallback((square: Square, player: 'white' | 'black') => {
    const success = engine.selectPiece(square, player)
    if (!success) return false

    const newPiece = player === 'white' ? engine.whiteHiddenPiece : engine.blackHiddenPiece
    setState(prev => ({
      ...prev,
      [player === 'white' ? 'whiteHiddenPiece' : 'blackHiddenPiece']: newPiece,
    }))
    return true
  }, [engine])

  const handleMakeMove = useCallback((from: Square, to: Square, promotion?: PieceType) => {
    const success = engine.makeMove(from, to, promotion)
    if (!success) return

    const isGameOver = engine.chess.isCheckmate() || engine.chess.isStalemate() || engine.chess.isThreefoldRepetition()
    if (isGameOver) {
      setCurrentPage('gameover')
      return
    }
  }, [engine])

  const handlePromotion = useCallback((piece: 'q' | 'r' | 'b' | 'n') => {
    if (!pendingMove) return

    const whiteHidden = engine.whiteHiddenPiece
    const blackHidden = engine.blackHiddenPiece
    const hidden = whiteHidden || blackHidden

    if (hidden && hidden.revealed && piece !== (hidden.type as any)) {
      console.log(`${hidden.type.toUpperCase()} REVEALED!`)
    }

    handleMakeMove(pendingMove.from, pendingMove.to, piece as PieceType)
    setShowPromotion(null)
    setPendingMove(null)
    setSelectedSquare(pendingMove.to)
  }, [pendingMove])

  const handleUndo = useCallback(() => {
    const undone = engine.undo()
    if (!undone) return

    // Clear selection state
    setSelectedSquare(null)
    setLegalMoves([])

    // Force React re-render after engine mutation
    setVersion(v => v + 1)

    // If we were on gameover screen, go back to game
    if (currentPage === 'gameover') {
      setCurrentPage('game')
    }
  }, [engine, currentPage])

  const handleRestart = useCallback(() => {
    const newEngine = createGameEngine()
    setEngine(newEngine)
    setState({ whiteHiddenPiece: null, blackHiddenPiece: null })
    setCurrentPage('select-white')
  }, [])

    const handleSquareClick = (square: Square) => {
    // Selection mode (select-white / select-black)
    if (currentPage === 'select-white' || currentPage === 'select-black') {
      const isSelectWhite = currentPage === 'select-white'
      const success = selectPiece(square, isSelectWhite ? 'white' : 'black')
      if (success) {
        setSelectedSquare(square)
      }
      return
    }

    // Game mode
    if (currentPage === 'game') {
      const piece = engine.chess.get(square as any)

      // Read live selectedSquare and its legalMoves from engine
      const currentSelectedSquare = selectedSquare
      const currentLegalMoves = currentSelectedSquare
        ? engine.getLegalMoves(currentSelectedSquare)
        : []

      // Clicking the same square that's already selected - deselect
      if (square === currentSelectedSquare) {
        setSelectedSquare(null)
        setLegalMoves([])
        return
      }

      // Check if clicking a valid destination square (from live legalMoves)
      const destMove = currentLegalMoves.find(m => (typeof m === 'string' ? m : m.to) === square)
      if (destMove) {
        // Execute the move - pass exactly the signature hq-engine.ts expects
        const from = currentSelectedSquare!
        const to = square
        const moved = engine.makeMove(from, to)
        if (!moved) {
          setSelectedSquare(null)
          setLegalMoves([])
          return
        }
        // Force React re-render after engine mutation
        setVersion(v => v + 1)
        setSelectedSquare(null)
        setLegalMoves([])

        const isGameOver = engine.chess.isCheckmate() || engine.chess.isStalemate()
        if (isGameOver) {
          setCurrentPage('gameover')
        }
        return
      }

      // Check if clicking another friendly piece - switch selection
      const currentTurn = engine.chess.turn()
      const pieceColor = piece?.color
      const isOwnPiece = piece && (pieceColor === currentTurn || (pieceColor === 'w' && currentTurn === 'w') || (pieceColor === 'b' && currentTurn === 'b'))
      if (isOwnPiece) {
        setSelectedSquare(square)
        const moves = engine.getLegalMoves(square)
        setLegalMoves(moves)
        return
      }

      // Invalid square - clear selection
      setSelectedSquare(null)
      setLegalMoves([])
    }
  }

  const renderHome = () => (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '60vh',
      padding: '2rem 1rem',
      textAlign: 'center',
    }}>
      <h1 style={{ fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '1rem' }}>
        Hidden Queen Chess
      </h1>
      <p style={{ fontSize: '1.2rem', marginBottom: '2rem', color: '#b8922e' }}>
        A game of secret identities and unexpected moves
      </p>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1.25fr)',
        gap: 0,
        maxWidth: '280px',
        marginBottom: '2rem',
        border: '3px solid #d4af37',
        borderRadius: '8px',
        overflow: 'hidden',
      }}>
        {['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'].map((piece, i) => (
          <div
            key={i}
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.5rem',
              backgroundColor: i % 2 ? '#6f6452' : '#dfd7c5',
            }}
          >
            {piece === 'k' && '♔'}
            {piece === 'q' && '♕'}
            {piece === 'r' && '♖'}
            {piece === 'b' && '♗'}
            {piece === 'n' && '♘'}
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={startNewGame}
        style={{
          fontSize: '1.5rem',
          padding: '1rem 2rem',
          background: '#d4af37',
          color: '#161512',
          border: 'none',
          borderRadius: '8px',
          fontWeight: 'bold',
          cursor: 'pointer',
          margin: '0.5rem',
          boxShadow: '0 4px 12px -2px rgba(0,0,0,0.3)',
        }}
      >
        Play Pass & Play
      </button>

      <button
        type="button"
        onClick={() => navigate('rules')}
        style={{
          marginTop: '0.5rem',
          color: '#d4af37',
          background: 'transparent',
          border: '2px solid #d4af37',
          borderRadius: '4px',
          padding: '0.5rem 1rem',
          cursor: 'pointer',
        }}
      >
        How to Play
      </button>
    </div>
  )

  const renderRules = () => (
    <div style={{
      maxWidth: '800px',
      margin: '0 auto',
      padding: '2rem 1rem',
    }}>
      <h1>How to Play</h1>

      <div style={{ marginBottom: '2rem' }}>
        <h2>Objective</h2>
        <p>
          Each player secretly selects one piece (not king or queen) at the start.
          That piece gains queen-like movement throughout the game.
          Its identity is revealed when it makes a move it couldn't normally make.
        </p>
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <h2>Setup</h2>
        <ul>
          <li>Each player secretly picks one individual Piece from their back rank: Pawn, Knight, Bishop, or Rook (Kings and original Queens are excluded)</li>
          <li>Selected pieces are marked with a subtle highlight</li>
          <li>Players pass devices to each other after making their selection</li>
        </ul>
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <h2>Movement</h2>
        <ul>
          <li>The selected Hidden Queen piece gains full queen movement (rook + bishop combined) from move 1</li>
          <li>This queen movement is active immediately, even before the piece's identity is revealed</li>
        </ul>
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <h2>Revelation</h2>
        <ul>
          <li>Your piece's identity is revealed when it makes a move it couldn't normally make</li>
          <li>Knight: non-L-shaped moves (not 2+1 or 1+2) reveal</li>
          <li>Bishop: non-diagonal moves reveal</li>
          <li>Rook: non-straight moves (not same file or rank) reveal</li>
          <li><strong>Critical:</strong> A Hidden Queen pawn <strong>never promotes</strong> when reaching the final rank - it stays a pawn but keeps queen movement</li>
          <li>Normal pawns (non-hidden) promote as usual</li>
        </ul>
      </div>

      <button type="button" onClick={() => navigate('home')} style={{
        marginTop: '1rem',
        padding: '0.75rem 1.5rem',
        background: '#d4af37',
        color: '#161512',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
      }}>
        Back to Home
      </button>
    </div>
  )

  const [selectionHint, setSelectionHint] = useState<string | null>(null)

  const handleSelectWhitePiece = (square: Square) => {
    const piece = engine.chess?.get(square as any)
    if (!piece) {
      setSelectionHint('No piece there')
      setTimeout(() => setSelectionHint(null), 2000)
      return
    }
    if (piece.color !== 'w') {
      setSelectionHint('Select your own piece')
      setTimeout(() => setSelectionHint(null), 2000)
      return
    }
    if (piece.type === 'k') {
      setSelectionHint('King cannot be a secret piece')
      setTimeout(() => setSelectionHint(null), 2000)
      return
    }
    if (piece.type === 'q') {
      setSelectionHint('Queen cannot be a secret piece')
      setTimeout(() => setSelectionHint(null), 2000)
      return
    }
    const success = selectPiece(square, 'white')
    if (success) {
      setSelectionHint(null)
    }
  }

  const handleSelectBlackPiece = (square: Square) => {
    const piece = engine.chess?.get(square as any)
    if (!piece) {
      setSelectionHint('No piece there')
      setTimeout(() => setSelectionHint(null), 2000)
      return
    }
    if (piece.color !== 'b') {
      setSelectionHint('Select your own piece')
      setTimeout(() => setSelectionHint(null), 2000)
      return
    }
    if (piece.type === 'k') {
      setSelectionHint('King cannot be a secret piece')
      setTimeout(() => setSelectionHint(null), 2000)
      return
    }
    if (piece.type === 'q') {
      setSelectionHint('Queen cannot be a secret piece')
      setTimeout(() => setSelectionHint(null), 2000)
      return
    }
    const success = selectPiece(square, 'black')
    if (success) {
      setSelectionHint(null)
    }
  }

  const renderSelectWhite = () => (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      padding: '1rem',
    }}>
      <h2 style={{ marginBottom: '0.5rem' }}>White's Secret Piece</h2>
      <p style={{ marginBottom: '0.5rem', color: '#b8922e' }}>
        Tap one of your pieces (Pawn, Knight, Bishop, or Rook)
      </p>
      {selectionHint && (
        <p style={{ marginBottom: '0.5rem', color: '#c4673d', fontWeight: 'bold' }}>{selectionHint}</p>
      )}
      {engine.whiteHiddenPiece && (
        <p style={{ marginBottom: '0.5rem', color: '#d4af37' }}>
          Selected: {engine.whiteHiddenPiece.type.charAt(0).toUpperCase() + engine.whiteHiddenPiece.type.slice(1)} ({engine.whiteHiddenPiece.square})
        </p>
      )}

      <Chessboard
        chess={engine.chess}
        selectedSquare={engine.whiteHiddenPiece?.square || null}
        legalMoves={[]}
                lastMoveTo={null}
        onSquareClick={square => handleSelectWhitePiece(square)}
      />

      <button
        type="button"
        onClick={() => navigate('handoff')}
        disabled={!engine.whiteHiddenPiece}
        style={{
          marginTop: '1rem',
          padding: '0.75rem 1.5rem',
          background: engine.whiteHiddenPiece ? '#d4af37' : '#444',
          color: '#161512',
          border: 'none',
          borderRadius: '4px',
          cursor: engine.whiteHiddenPiece ? 'pointer' : 'not-allowed',
          fontWeight: 'bold',
        }}
      >
        Confirm White Secret Piece
      </button>
    </div>
  )

  const renderHandoff = () => (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '60vh',
      padding: '2rem 1rem',
      textAlign: 'center',
    }}>
      <h2 style={{ fontSize: '1.8rem', marginBottom: '1rem' }}>Pass Device to Black</h2>
      <p style={{ fontSize: '1.2rem', marginBottom: '2rem', color: '#b8922e' }}>
        Black will now select their secret piece
      </p>

      <button
        type="button"
        onClick={() => navigate('select-black')}
        style={{
          padding: '1rem 2rem',
          background: '#d4af37',
          color: '#161512',
          border: 'none',
          borderRadius: '8px',
          fontWeight: 'bold',
          fontSize: '1.2rem',
        }}
      >
        Reveal Black Selection
      </button>

      <button
        type="button"
        onClick={() => navigate('home')}
        style={{
          marginTop: '1rem',
          padding: '0.75rem 1.5rem',
          background: 'transparent',
          border: '2px solid #d4af37',
          borderRadius: '4px',
          cursor: 'pointer',
        }}
      >
        Cancel
      </button>
    </div>
  )

  const renderSelectBlack = () => (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      padding: '1rem',
    }}>
      <h2 style={{ marginBottom: '0.5rem' }}>Black's Secret Piece</h2>
      <p style={{ marginBottom: '0.5rem', color: '#b8922e' }}>
        Tap one of your pieces (Pawn, Knight, Bishop, or Rook)
      </p>
      {selectionHint && (
        <p style={{ marginBottom: '0.5rem', color: '#c4673d', fontWeight: 'bold' }}>{selectionHint}</p>
      )}
      {engine.blackHiddenPiece && (
        <p style={{ marginBottom: '0.5rem', color: '#d4af37' }}>
          Selected: {engine.blackHiddenPiece.type.charAt(0).toUpperCase() + engine.blackHiddenPiece.type.slice(1)} ({engine.blackHiddenPiece.square})
        </p>
      )}

      <Chessboard
        chess={engine.chess}
        selectedSquare={engine.blackHiddenPiece?.square || null}
        legalMoves={[]}
                lastMoveTo={null}
        onSquareClick={square => handleSelectBlackPiece(square)}
      />

      <button
        type="button"
        onClick={() => navigate('game')}
        disabled={!engine.whiteHiddenPiece || !engine.blackHiddenPiece}
        style={{
          marginTop: '1rem',
          padding: '0.75rem 1.5rem',
          background: (!engine.whiteHiddenPiece || !engine.blackHiddenPiece) ? '#444' : '#d4af37',
          color: '#161512',
          border: 'none',
          borderRadius: '4px',
          cursor: (!engine.whiteHiddenPiece || !engine.blackHiddenPiece) ? 'not-allowed' : 'pointer',
          fontWeight: 'bold',
        }}
      >
        Confirm Black Secret Piece
      </button>
    </div>
  )

  const renderGame = () => {
    if (!engine.chess) return null

    const moveHistory: string[] = engine.chess.history({ verbose: false })
    const lastMoveTo = moveHistory.length >= 1 ? moveHistory[moveHistory.length - 1].slice(2) as Square : null

    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '1rem',
        padding: '1rem',
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          fontSize: '1.3rem',
          fontWeight: 'bold',
        }}>
          <span style={{ color: engine.chess.turn() === 'w' ? '#d4af37' : '#b8922e' }}>
            {engine.chess.turn() === 'w' ? 'White' : 'Black'}'s Turn
          </span>
          {engine.chess.isCheck() && (
            <span style={{ color: '#c4673d', fontSize: '1rem' }}>⚠ Check</span>
          )}
        </div>

        {engine.whiteHiddenPiece?.lastEvent && (
          <div style={{
            background: '#d4af37',
            color: '#161512',
            padding: '0.75rem 1rem',
            borderRadius: '4px',
            fontWeight: 'bold',
            textAlign: 'center',
            width: '100%',
            maxWidth: 'min(94vw, 480px)',
            marginBottom: '0.5rem',
          }}>
            {engine.whiteHiddenPiece.lastEvent}
          </div>
        )}
        {engine.blackHiddenPiece?.lastEvent && (
          <div style={{
            background: '#d4af37',
            color: '#161512',
            padding: '0.75rem 1rem',
            borderRadius: '4px',
            fontWeight: 'bold',
            textAlign: 'center',
            width: '100%',
            maxWidth: 'min(94vw, 480px)',
            marginBottom: '0.5rem',
          }}>
            {engine.blackHiddenPiece.lastEvent}
          </div>
        )}

        <Chessboard
          key={version}
          chess={engine.chess}
          selectedSquare={selectedSquare}
          legalMoves={legalMoves.map(m => (typeof m === 'string' ? m : m.to))}
          lastMoveTo={lastMoveTo}
          flipped={isFlipped}
          onSquareClick={handleSquareClick}
        />

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '0.5rem',
          width: '100%',
          maxWidth: 'min(94vw, 480px)',
        }}>
          <button type="button" onClick={handleUndo} style={{ padding: '0.75rem' }}>Undo</button>
          <button type="button" onClick={() => setIsFlipped(f => !f)} style={{ padding: '0.75rem' }}>Flip</button>
          <button type="button" onClick={handleRestart} style={{ padding: '0.75rem' }}>Restart</button>
        </div>

        {(state.whiteHiddenPiece || state.blackHiddenPiece) && (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            background: 'rgba(212, 175, 55, 0.15)',
            border: '1px solid rgba(212, 175, 55, 0.5)',
            borderRadius: '4px',
            padding: '0.5rem 1rem',
            marginTop: '0.5rem',
          }}>
            {state.whiteHiddenPiece?.captured ? (
              <span>White's hidden piece: Captured (was {state.whiteHiddenPiece.type.charAt(0).toUpperCase() + state.whiteHiddenPiece.type.slice(1)})</span>
            ) : state.whiteHiddenPiece?.revealed ? (
              <span>White's hidden piece: <span style={{ fontWeight: 'bold' }}>{state.whiteHiddenPiece.type}</span> <span style={{ color: '#d4af37' }}>(REVEALED)</span></span>
            ) : state.whiteHiddenPiece ? (
              <span>White's hidden piece: Hidden (unrevealed)</span>
            ) : null}
            {state.blackHiddenPiece?.captured ? (
              <span>Black's hidden piece: Captured (was {state.blackHiddenPiece.type.charAt(0).toUpperCase() + state.blackHiddenPiece.type.slice(1)})</span>
            ) : state.blackHiddenPiece?.revealed ? (
              <span>Black's hidden piece: <span style={{ fontWeight: 'bold' }}>{state.blackHiddenPiece.type}</span> <span style={{ color: '#d4af37' }}>(REVEALED)</span></span>
            ) : state.blackHiddenPiece ? (
              <span>Black's hidden piece: Hidden (unrevealed)</span>
            ) : null}
            <span style={{ fontSize: '0.75rem', color: '#888', opacity: 0.7 }}>v8</span>
          </div>
        )}

        {moveHistory.length > 0 && (
          <div style={{
            width: '100%',
            maxWidth: 'min(94vw, 480px)',
            marginTop: '0.5rem',
          }}>
            <h3 style={{ fontSize: '1rem', marginBottom: '0.25rem' }}>Move History</h3>
            <div style={{
              fontSize: '0.9rem',
              fontFamily: 'monospace',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.5rem',
            }}>
              {moveHistory.map((mv, i) => (
                <span key={i}>{Math.floor(i / 2) + 1}. {mv}</span>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  const renderGameOver = () => {
    const isCheckmate = engine.chess.isCheckmate()
    const isStalemate = engine.chess.isStalemate()

    let message = 'Draw!'
    let isWinner = false
    if (isCheckmate) {
      message = `${engine.chess.turn() === 'w' ? 'Black' : 'White'} wins by checkmate!`
      isWinner = true
    } else if (isStalemate) {
      message = 'Stalemate! The game is a draw.'
    }

    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
        padding: '2rem 1rem',
        textAlign: 'center',
      }}>
        <div style={{
          padding: '2rem',
          border: '2px solid #d4af37',
          borderRadius: '8px',
          marginBottom: '1rem',
        }}>
          <h2 style={{ margin: '0 0 0.5rem 0', color: isWinner ? '#d4af37' : '#b8922e' }}>{message}</h2>
          {state.whiteHiddenPiece && state.whiteHiddenPiece.revealed && (
            <p style={{ margin: '0.25rem 0' }}>White: {state.whiteHiddenPiece.type}</p>
          )}
          {state.blackHiddenPiece && state.blackHiddenPiece.revealed && (
            <p style={{ margin: '0.25rem 0' }}>Black: {state.blackHiddenPiece.type}</p>
          )}
        </div>

        <button type="button" onClick={handleRestart} style={{
          padding: '1rem 2rem',
          background: '#d4af37',
          color: '#161512',
          border: 'none',
          borderRadius: '4px',
          fontWeight: 'bold',
        }}>
          Play Again
        </button>

        <button type="button" onClick={() => navigate('home')} style={{
          marginTop: '1rem',
          padding: '0.75rem 1.5rem',
          background: 'transparent',
          border: '2px solid #d4af37',
          borderRadius: '4px',
          cursor: 'pointer',
        }}>
          Home
        </button>
      </div>
    )
  }

  // Promotion modal
  if (showPromotion && pendingMove) {
    return (
      <div style={{
        position: 'fixed',
        top: '0',
        left: '0',
        right: '0',
        bottom: '0',
        background: 'rgba(0, 0, 0, 0.75)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: '1000',
      }}>
        <div style={{
          background: '#21201d',
          border: '2px solid #d4af37',
          borderRadius: '8px',
          padding: '2rem',
          display: 'grid',
          gap: '1rem',
          textAlign: 'center',
        }}>
          <h3 style={{ margin: '0', color: '#f5f0e6' }}>Promote Pawn</h3>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            {(['q', 'r', 'b', 'n'] as const).map(piece => (
              <button
                key={piece}
                type="button"
                onClick={() => handlePromotion(piece)}
                style={{
                  fontSize: '2rem',
                  padding: '0.5rem',
                  background: '#21201d',
                  border: '2px solid #d4af37',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  color: '#f5f0e6',
                }}
              >
                {piece === 'q' && '♕'}
                {piece === 'r' && '♖'}
                {piece === 'b' && '♗'}
                {piece === 'n' && '♘'}
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'grid',
      gridTemplateRows: 'auto 1fr auto',
    }}>
      {currentPage === 'home' && renderHome()}
      {currentPage === 'rules' && renderRules()}
      {currentPage === 'select-white' && renderSelectWhite()}
      {currentPage === 'handoff' && renderHandoff()}
      {currentPage === 'select-black' && renderSelectBlack()}
      {currentPage === 'game' && renderGame()}
      {currentPage === 'gameover' && renderGameOver()}

      <nav style={{
        display: 'flex',
        justifyContent: 'center',
        gap: '0.5rem',
        background: '#21201d',
        padding: '0.5rem',
        borderTop: '1px solid #3a3a3a',
        borderBottom: '1px solid #3a3a3a',
      }}>
        <button type="button" onClick={() => navigate('home')} style={{ padding: '0.5rem 1rem' }}>Home</button>
        <button type="button" onClick={() => navigate('rules')} style={{ padding: '0.5rem 1rem' }}>Rules</button>
        <button type="button" onClick={() => navigate('select-white')} style={{ padding: '0.5rem 1rem' }}>New Game</button>
      </nav>
    </div>
  )
}

export default App