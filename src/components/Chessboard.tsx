import React from 'react'
import { Chess } from 'chess.js'
import { ChessPiece } from './ChessPieces'

type SquareStr = string

interface ChessboardProps {
  chess: Chess
  selectedSquare: SquareStr | null
  legalMoves: SquareStr[]
  lastMoveTo: SquareStr | null
  flipped?: boolean
  onSquareClick: (square: SquareStr) => void
}

const BoardSquare: React.FC<{
  rank: number
  file: number
  piece: { type: string; color: 'w' | 'b' } | null
  isDark: boolean
  isLastMove: boolean
  isLegal: boolean
  isSelected: boolean
  isCapture: boolean
  onClick: () => void
}> = ({ rank: _rank, file: _file, piece, isDark, isLastMove, isLegal, isSelected, isCapture, onClick }) => {
  void _rank
  void _file
  const lightSq = '#dfd7c5'
  const darkSq = '#6f6452'
  const lastMoveColor = '#a8551d'

  let bgColor = isDark ? darkSq : lightSq
  if (isLastMove) bgColor = lastMoveColor
  else if (isSelected) {
    bgColor = 'rgba(212, 175, 55, 0.42)'
  }

  const dotColor = 'rgba(20, 18, 15, 0.34)'

  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: bgColor,
        border: isSelected ? '2px solid #d4af37' : 'none',
        borderRadius: isSelected ? '4px' : '0',
        padding: '0',
        margin: '0',
        position: 'relative',
        cursor: 'pointer',
        touchAction: 'manipulation',
        outline: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 0,
        minHeight: 0,
        overflow: 'visible',
      }}
      tabIndex={0}
    >
      {piece && (
        <ChessPiece type={piece.type as any} color={piece.color} />
      )}
      {isLegal && !piece && (
        <div style={{
          position: 'absolute',
          width: '28%',
          height: '28%',
          borderRadius: '50%',
          backgroundColor: dotColor,
          pointerEvents: 'none',
        }} />
      )}
      {isLegal && piece && isCapture && (
        <div style={{
          position: 'absolute',
          width: '84%',
          height: '84%',
          borderRadius: '50%',
          border: '4px solid rgba(20, 18, 15, 0.34)',
          boxSizing: 'border-box',
          pointerEvents: 'none',
        }} />
      )}
    </button>
  )
}

const Chessboard: React.FC<ChessboardProps> = ({
  chess,
  selectedSquare,
  legalMoves,
  lastMoveTo,
  flipped = false,
  onSquareClick,
}) => {
  const legalMovesSet = new Set(legalMoves)
  const lastMoveDest = lastMoveTo
  const isLastMoveDest = (sq: string) => sq === lastMoveDest

  // Generate ranks and files arrays based on flipped state
  const ranks = flipped ? ['1','2','3','4','5','6','7','8'] : ['8','7','6','5','4','3','2','1']
  const files = flipped ? ['h','g','f','e','d','c','b','a'] : ['a','b','c','d','e','f','g','h']

  const squares: SquareStr[] = []
  for (const rank of ranks) {
    for (const file of files) {
      squares.push(`${file}${rank}`)
    }
  }

  return (
    <div className="chessboard" style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(8, minmax(0, 1fr))',
      gridTemplateRows: 'repeat(8, minmax(0, 1fr))',
      width: 'min(94vw, 440px)',
      height: 'min(94vw, 440px)',
      aspectRatio: '1 / 1',
      border: '4px solid #d4af37',
      borderRadius: '8px',
      boxSizing: 'border-box',
      margin: '0 auto',
    } as React.CSSProperties}>
      {squares.map((square, index) => {
        const file = (index % 8) + 97
        const isDark = ((8 - Math.floor(index / 8)) + file) % 2 === 1
        const piece = chess?.get(square as any)
        const isLastMove = isLastMoveDest(square)
        const isLegal = legalMovesSet.has(square)
        const isSelected = selectedSquare === square
        const currentTurn = chess?.turn() || 'w'
        const isCapture = isLegal && !!piece && piece.color !== currentTurn

        return (
          <BoardSquare
            key={square}
            rank={8 - Math.floor(index / 8)}
            file={file}
            piece={piece || null}
            isDark={isDark}
            isLastMove={isLastMove}
            isLegal={isLegal}
            isSelected={isSelected}
            isCapture={isCapture}
            onClick={() => onSquareClick(square)}
          />
        )
      })}
    </div>
  )
}

export default Chessboard