import { Chess } from 'chess.js'

export type PieceType = 'pawn' | 'knight' | 'bishop' | 'rook'

export interface HiddenPiece {
  id: string
  square: string | null
  type: PieceType
  revealed: boolean
  captured: boolean
  lastEvent?: string
}

export interface GameEngine {
  chess: Chess
  whiteHiddenPiece: HiddenPiece | null
  blackHiddenPiece: HiddenPiece | null
  moveHistory: string[]
  selectPiece(square: string, player: 'white' | 'black'): boolean
  makeMove(from: string, to: string, promotion?: PieceType): boolean
  undo(): boolean
  restart(): void
  isRevealingMove(move: any, hiddenPiece: HiddenPiece, color: 'w' | 'b'): boolean
  canSelectPiece(square: string): boolean
  isKingSafe(): boolean
  getLegalMoves(from?: string): MoveInfo[]
}

export interface MoveInfo {
  from: string
  to: string
  promotion?: 'q' | 'r' | 'b' | 'n'
  isReveal?: boolean
}

interface GameContext {
  chess: Chess
  whiteHiddenPiece: HiddenPiece | null
  blackHiddenPiece: HiddenPiece | null
  moveHistory: string[]
  checkRevelation: (move: any, moveColor: 'w' | 'b') => void
  updateMoveHistory: () => void
}

let pieceIdCounter = 0

function generatePieceId(): string {
  return `piece-${++pieceIdCounter}`
}

function mapPieceType(type: string): PieceType {
  const map: Record<string, PieceType> = {
    p: 'pawn',
    n: 'knight',
    b: 'bishop',
    r: 'rook',
  }
  return map[type]
}

const QUEEN_DIRECTIONS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]

function stringToCoord(square: string): { file: number; rank: number } {
  return { file: square.charCodeAt(0) - 97, rank: parseInt(square.charAt(1)) }
}

function coordToString(file: number, rank: number): string {
  return String.fromCharCode(97 + file) + rank
}

function getHiddenQueenMoves(chess: Chess, from: string, secretKey: HiddenPiece | null, color: 'w' | 'b'): MoveInfo[] {
  const moves: MoveInfo[] = []
  if (!secretKey || secretKey.square !== from) return moves

  const { file, rank } = stringToCoord(from)

  for (const [df, dr] of QUEEN_DIRECTIONS) {
    let f = file + df
    let r = rank + dr
    while (f >= 0 && f < 8 && r >= 1 && r <= 8) {
      const to = coordToString(f, r)
      const piece = chess.get(to as any)

      if (!piece) {
        moves.push({ from, to })
      } else if (piece.color !== color) {
        moves.push({ from, to })
        break
      } else {
        break
      }
      f += df
      r += dr
    }
  }

  return moves
}

export function createGameEngine(): GameEngine {
  pieceIdCounter = 0
  const chess = new Chess()

  const ctx: GameContext = {
    chess,
    whiteHiddenPiece: null,
    blackHiddenPiece: null,
    moveHistory: [],
    checkRevelation: (): void => {},
    updateMoveHistory: (): void => {},
  }

  ctx.checkRevelation = (move: any, moveColor: 'w' | 'b'): void => {
    if (ctx.whiteHiddenPiece && !ctx.whiteHiddenPiece.revealed) {
      const revealing = isRevealingMove(move, ctx.whiteHiddenPiece, ctx.chess, moveColor)
      if (revealing) {
        ctx.whiteHiddenPiece.revealed = true
      }
    }
    if (ctx.blackHiddenPiece && !ctx.blackHiddenPiece.revealed) {
      const revealing = isRevealingMove(move, ctx.blackHiddenPiece, ctx.chess, moveColor)
      if (revealing) {
        ctx.blackHiddenPiece.revealed = true
      }
    }
  }

  ctx.updateMoveHistory = (): void => {
    ctx.moveHistory = ctx.chess.history()
  }

  return {
    get chess(): Chess { return ctx.chess },
    set chess(value: Chess) { ctx.chess = value },

    get whiteHiddenPiece(): HiddenPiece | null { return ctx.whiteHiddenPiece },
    set whiteHiddenPiece(value: HiddenPiece | null) { ctx.whiteHiddenPiece = value },

    get blackHiddenPiece(): HiddenPiece | null { return ctx.blackHiddenPiece },
    set blackHiddenPiece(value: HiddenPiece | null) { ctx.blackHiddenPiece = value },

    get moveHistory(): string[] { return ctx.moveHistory },
    set moveHistory(value: string[]) { ctx.moveHistory = value },

    selectPiece(square: string, player: 'white' | 'black'): boolean {
      if (!this.canSelectPiece(square)) {
        return false
      }

      const piece = ctx.chess.get(square as any)
      if (!piece) return false

      if (piece.type === 'k' || piece.type === 'q') {
        return false
      }

      const pieceType: PieceType = mapPieceType(piece.type)
      const newPiece: HiddenPiece = {
        id: generatePieceId(),
        square,
        type: pieceType,
        revealed: false,
        captured: false,
      }

      if (player === 'white') {
        ctx.whiteHiddenPiece = newPiece
      } else {
        ctx.blackHiddenPiece = newPiece
      }

      return true
    },

    makeMove(from: string, to: string, promotion?: PieceType): boolean {
      const color = ctx.chess.turn()
      const secretKey = color === 'w' ? ctx.whiteHiddenPiece : ctx.blackHiddenPiece
      const opponentHidden = color === 'w' ? ctx.blackHiddenPiece : ctx.whiteHiddenPiece

      const isHiddenQueenMove = secretKey && secretKey.square === from

      // Check if this move captures opponent's Hidden Queen
      const isCaptureOpponentHQ = opponentHidden && !opponentHidden.captured && opponentHidden.square === to

      if (isHiddenQueenMove) {
        const movingPiece = ctx.chess.get(from as any)
        if (!movingPiece) return false

        // Check if this move would reveal the piece (only if not already revealed)
        const wasRevealed = secretKey.revealed
        const isRevealing = !wasRevealed && isRevealingMove({ from, to }, secretKey, ctx.chess, color)
        const isHiddenQueenPawnPromotion = movingPiece.type === 'p' && ((color === 'w' && parseInt(to.charAt(1)) === 8) || (color === 'b' && parseInt(to.charAt(1)) === 1))

        // For queen-only moves or HQ pawn promotion, use chess.js with temp piece type
        if (isRevealing || isHiddenQueenPawnPromotion) {
          // Temporarily change the piece to queen to make the move legal
          ctx.chess.remove(from as any)
          ctx.chess.put({ type: 'q', color: movingPiece.color }, from as any)

          const move: any = { from, to, promotion: 'q' }
          const validMove = ctx.chess.move(move)
          if (!validMove) {
            // Restore on failure
            ctx.chess.remove(from as any)
            ctx.chess.put({ type: movingPiece.type, color: movingPiece.color }, from as any)
            return false
          }

          // Change the moved piece back to original type (keep pawn as pawn)
          ctx.chess.remove(to as any)
          ctx.chess.put({ type: movingPiece.type, color: movingPiece.color }, to as any)

          secretKey.square = to
          if (!wasRevealed && (isRevealing || isHiddenQueenPawnPromotion)) {
            secretKey.revealed = true
          }
          ctx.updateMoveHistory()
          return true
        }
      }

      // For normal moves, use chess.js and then update secret square
      const move: any = { from, to }
      if (promotion) {
        move.promotion = promotion === 'pawn' ? 'q' : (promotion === 'knight' ? 'n' : promotion === 'bishop' ? 'b' : 'r')
      }

      const validMove = ctx.chess.move(move)
      if (!validMove) {
        return false
      }

      // Update secret piece square if it moved
      if (isHiddenQueenMove) {
        secretKey.square = to
      }

      // Check for capture of opponent's Hidden Queen
      if (isCaptureOpponentHQ) {
        const pieceTypeNames: Record<PieceType, string> = { pawn: 'Pawn', knight: 'Knight', bishop: 'Bishop', rook: 'Rook' }
        const opponentColorName = color === 'w' ? 'Black' : 'White'
        opponentHidden.captured = true
        opponentHidden.revealed = true
        opponentHidden.square = null
        opponentHidden.lastEvent = `${opponentColorName}'s Hidden Queen (${pieceTypeNames[opponentHidden.type]}) captured!`
      }

      ctx.checkRevelation(validMove, color)
      ctx.updateMoveHistory()
      return true
    },

    undo(): boolean {
      if (ctx.moveHistory.length === 0) {
        return false
      }

      // chess.undo() returns the undone move in verbose format
      const undoneMove = ctx.chess.undo()
      if (!undoneMove) {
        return false
      }

      const from = undoneMove.from
      const to = undoneMove.to
      const undoneColor = undoneMove.color // 'w' or 'b' - the color that made the undone move

      // After undo, restore hidden piece square if it was the piece that moved
      if (ctx.whiteHiddenPiece && ctx.whiteHiddenPiece.square === to) {
        ctx.whiteHiddenPiece.square = from
      }
      if (ctx.blackHiddenPiece && ctx.blackHiddenPiece.square === to) {
        ctx.blackHiddenPiece.square = from
      }

      // After undo, check if we need to restore a captured Hidden Queen
      // undoneColor is the color that MADE the capture
      // If White made the capture, Black's HQ was captured
      if (undoneColor === 'w') {
        if (ctx.blackHiddenPiece && ctx.blackHiddenPiece.captured) {
          ctx.blackHiddenPiece.captured = false
          ctx.blackHiddenPiece.square = to
          ctx.blackHiddenPiece.lastEvent = undefined
        }
      } else {
        if (ctx.whiteHiddenPiece && ctx.whiteHiddenPiece.captured) {
          ctx.whiteHiddenPiece.captured = false
          ctx.whiteHiddenPiece.square = to
          ctx.whiteHiddenPiece.lastEvent = undefined
        }
      }

      // After undo, recompute revealed status from scratch based on current board
      if (ctx.whiteHiddenPiece) {
        const moves = ctx.chess.history({ verbose: true })
        let revealed = false
        for (const m of moves) {
          if (isRevealingMove(m, ctx.whiteHiddenPiece, ctx.chess, 'w')) {
            revealed = true
          }
        }
        ctx.whiteHiddenPiece.revealed = revealed
      }
      if (ctx.blackHiddenPiece) {
        const moves = ctx.chess.history({ verbose: true })
        let revealed = false
        for (const m of moves) {
          if (isRevealingMove(m, ctx.blackHiddenPiece, ctx.chess, 'b')) {
            revealed = true
          }
        }
        ctx.blackHiddenPiece.revealed = revealed
      }

      ctx.moveHistory = ctx.chess.history()
      return true
    },

    restart(): void {
      ctx.chess = new Chess()
      ctx.whiteHiddenPiece = null
      ctx.blackHiddenPiece = null
      ctx.moveHistory = []
    },

    isRevealingMove(move: any, hiddenPiece: HiddenPiece, color: 'w' | 'b'): boolean {
      return isRevealingMove(move, hiddenPiece, ctx.chess, color)
    },

    canSelectPiece(square: string): boolean {
      const piece = ctx.chess.get(square as any)
      if (!piece) return false
      if (piece.type === 'k' || piece.type === 'q') return false
      return true
    },

    isKingSafe(): boolean {
      return !ctx.chess.inCheck()
    },

    getLegalMoves(from?: string): MoveInfo[] {
      const allMoves = ctx.chess.moves({ verbose: true })
      let result: MoveInfo[] = allMoves.map(m => ({
        from: m.from,
        to: m.to,
        promotion: m.promotion as 'q' | 'r' | 'b' | 'n' | undefined,
      }))

      if (from) {
        const color = ctx.chess.turn()
        const secretKey = color === 'w' ? ctx.whiteHiddenPiece : ctx.blackHiddenPiece
        // Only grant Hidden Queen moves if not captured
        if (secretKey && !secretKey.captured) {
          const hiddenQueenMoves = getHiddenQueenMoves(ctx.chess, from, secretKey, color)
          const existingFromMoves = result.filter(m => m.from === from).map(m => m.to)
          for (const hqm of hiddenQueenMoves) {
            if (!existingFromMoves.includes(hqm.to)) {
              result.push({ ...hqm, from })
            }
          }
        }
        result = result.filter(m => m.from === from)
      }

      return result
    },
  }
}

function isNormalPawnMove(move: any, chess: Chess, color: 'w' | 'b'): boolean {
  const { from, to, flags } = move
  const fromFile = from.charCodeAt(0) - 97
  const toFile = to.charCodeAt(0) - 97
  const fromRank = parseInt(from.charAt(1))
  const toRank = parseInt(to.charAt(1))
  const fileDiff = Math.abs(toFile - fromFile)
  const rankDiff = Math.abs(toRank - fromRank)
  const forwardDir = color === 'w' ? 1 : -1

  // 1-step forward push to empty square
  if (fileDiff === 0 && rankDiff === 1 && toRank - fromRank === forwardDir) {
    const target = chess.get(to as any)
    return !target
  }

  // 2-step starting push to empty squares
  if (fileDiff === 0 && rankDiff === 2 && (fromRank === 2 || fromRank === 7) && toRank - fromRank === 2 * forwardDir) {
    const target = chess.get(to as any)
    const middleRank = fromRank + forwardDir
    const middleSquare = String.fromCharCode(97 + fromFile) + middleRank
    const middlePiece = chess.get(middleSquare as any)
    return !target && !middlePiece
  }

  // Standard diagonal capture of enemy piece
  if (fileDiff === 1 && rankDiff === 1 && toRank - fromRank === forwardDir) {
    const target = chess.get(to as any)
    if (target && target.color !== color) return true
  }

  // En passant capture: flags contains 'e'
  if (flags && flags.includes('e')) {
    return true
  }

  return false
}

export function isRevealingMove(move: any, hiddenPiece: HiddenPiece, chess: Chess, color: 'w' | 'b'): boolean {
  const { type: hiddenType } = hiddenPiece
  const { from, to, promotion } = move

  // Only check if this move is from the hidden piece's square
  if (hiddenPiece.square !== from) return false

  const isWhiteTurn = color === 'w'

  if (promotion) {
    const fromRank = parseInt(from.charAt(1))
    const toRank = parseInt(to.charAt(1))
    const reachedFinalRank = isWhiteTurn ? toRank === 8 : toRank === 1

    if (reachedFinalRank) {
      if (hiddenType === 'pawn') {
        return false // pawn promotion is normal
      }

      const fromFile = from.charCodeAt(0) - 97
      const toFile = to.charCodeAt(0) - 97
      const rankDiff = Math.abs(toRank - fromRank)
      const fileDiff = Math.abs(toFile - fromFile)

      if (hiddenType === 'knight') {
        const isNormalKnightMove = (fileDiff === 1 && rankDiff === 2) || (fileDiff === 2 && rankDiff === 1)
        return !isNormalKnightMove
      }

      if (hiddenType === 'bishop') {
        return fileDiff !== rankDiff
      }

      if (hiddenType === 'rook') {
        return fileDiff !== 0 && rankDiff !== 0
      }
    }
    return false
  }

  if (hiddenType === 'knight') {
    const fromFile = from.charCodeAt(0) - 97
    const toFile = to.charCodeAt(0) - 97
    const fromRank = parseInt(from.charAt(1))
    const toRank = parseInt(to.charAt(1))
    const fileDiff = Math.abs(toFile - fromFile)
    const rankDiff = Math.abs(toRank - fromRank)
    const isNormalKnightMove = (fileDiff === 1 && rankDiff === 2) || (fileDiff === 2 && rankDiff === 1)
    if (!isNormalKnightMove) return true
    return false
  }

  if (hiddenType === 'bishop') {
    const fromFile = from.charCodeAt(0) - 97
    const toFile = to.charCodeAt(0) - 97
    const fromRank = parseInt(from.charAt(1))
    const toRank = parseInt(to.charAt(1))
    const fileDiff = Math.abs(toFile - fromFile)
    const rankDiff = Math.abs(toRank - fromRank)
    if (fileDiff !== rankDiff) return true
    return false
  }

  if (hiddenType === 'rook') {
    const fromFile = from.charCodeAt(0) - 97
    const toFile = to.charCodeAt(0) - 97
    const fromRank = parseInt(from.charAt(1))
    const toRank = parseInt(to.charAt(1))
    const fileDiff = Math.abs(toFile - fromFile)
    const rankDiff = Math.abs(toRank - fromRank)
    if (fileDiff !== 0 && rankDiff !== 0) return true
    return false
  }

  if (hiddenType === 'pawn') {
    return !isNormalPawnMove(move, chess, isWhiteTurn ? 'w' : 'b')
  }

  return false
}

export function boardToFEN(board: (string | null)[]): string {
  const rows: string[] = []
  for (let rank = 7; rank >= 0; rank--) {
    let emptyCount = 0
    let row = ''
    for (let file = 0; file < 8; file++) {
      const piece = board[rank * 8 + file]
      if (piece) {
        if (emptyCount > 0) {
          row += emptyCount.toString()
          emptyCount = 0
        }
        row += piece
      } else {
        emptyCount++
      }
    }
    if (emptyCount > 0) {
      row += emptyCount.toString()
    }
    rows.push(row)
  }
  return rows.join('/')
}