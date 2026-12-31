import React from 'react'

type PieceKey = 'p' | 'n' | 'b' | 'r' | 'q' | 'k' | 'P' | 'N' | 'B' | 'R' | 'Q' | 'K'
type ColorKey = 'w' | 'b' | 'white' | 'black'

interface ChessPieceProps {
  type: PieceKey
  color: ColorKey
}

const normalizeColor = (color: ColorKey): 'w' | 'b' => {
  return (color === 'w' || color === 'white') ? 'w' : 'b'
}

const normalizeType = (type: PieceKey): 'P' | 'N' | 'B' | 'R' | 'Q' | 'K' => {
  const upper = type.toUpperCase()
  if (upper === 'P' || upper === 'p') return 'P'
  if (upper === 'N' || upper === 'n') return 'N'
  if (upper === 'B' || upper === 'b') return 'B'
  if (upper === 'R' || upper === 'r') return 'R'
  if (upper === 'Q' || upper === 'q') return 'Q'
  return 'K'
}

export const ChessPiece: React.FC<ChessPieceProps> = ({ type, color }) => {
  const c = normalizeColor(color)
  const t = normalizeType(type)
  const pieceCode = `${c}${t}`

  return (
    <img
      src={`/pieces/${pieceCode}.svg`}
      alt={`${pieceCode}`}
      draggable={false}
      style={{
        width: '90%',
        height: '90%',
        maxWidth: 'none',
        maxHeight: 'none',
        objectFit: 'contain',
        display: 'block',
        flexShrink: 0,
        pointerEvents: 'none',
        userSelect: 'none',
      }}
    />
  )
}

export default ChessPiece