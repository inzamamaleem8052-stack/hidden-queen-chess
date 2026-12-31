import { WebSocketServer, WebSocket } from 'ws'
import { createServer, IncomingMessage } from 'http'
import { Chess } from 'chess.js'
import { randomUUID } from 'crypto'

const PORT = Number(process.env.PORT || process.env.MP_PORT || 5176)

type PieceType = 'pawn' | 'knight' | 'bishop' | 'rook'

interface HiddenPiece {
  id: string
  square: string | null
  type: PieceType
  revealed: boolean
  captured: boolean
  lastEvent?: string
}

interface Player {
  ws: WebSocket
  color: 'w' | 'b'
  name?: string
  ready: boolean
  hiddenPiece?: HiddenPiece
}

interface Game {
  id: string
  chess: Chess
  white: Player
  black: Player
  whiteHiddenPiece: HiddenPiece | null
  blackHiddenPiece: HiddenPiece | null
  moveHistory: string[]
  startTime: number
  timeControl: number // ms
  whiteTime: number
  blackTime: number
  lastMoveTime: number
  status: 'setup' | 'playing' | 'finished' | 'aborted'
  result?: string
  drawOfferedBy?: 'w' | 'b'
  rematchOfferedBy?: 'w' | 'b'
  abortedBy?: 'w' | 'b'
}

const QUEEN_DIRECTIONS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]

function stringToCoord(square: string): { file: number; rank: number } {
  return { file: square.charCodeAt(0) - 97, rank: parseInt(square.charAt(1)) }
}

function coordToString(file: number, rank: number): string {
  return String.fromCharCode(97 + file) + rank
}

function mapPieceType(type: string): PieceType {
  const map: Record<string, PieceType> = {
    p: 'pawn', n: 'knight', b: 'bishop', r: 'rook',
  }
  return map[type]
}

function getHiddenQueenMoves(chess: Chess, from: string, secretKey: HiddenPiece | null, color: 'w' | 'b'): { from: string; to: string }[] {
  const moves: { from: string; to: string }[] = []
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

function isNormalPawnMove(move: any, chess: Chess, color: 'w' | 'b'): boolean {
  const { from, to, flags } = move
  const fromFile = from.charCodeAt(0) - 97
  const toFile = to.charCodeAt(0) - 97
  const fromRank = parseInt(from.charAt(1))
  const toRank = parseInt(to.charAt(1))
  const fileDiff = Math.abs(toFile - fromFile)
  const rankDiff = Math.abs(toRank - fromRank)
  const forwardDir = color === 'w' ? 1 : -1

  if (fileDiff === 0 && rankDiff === 1 && toRank - fromRank === forwardDir) {
    const target = chess.get(to as any)
    return !target
  }

  if (fileDiff === 0 && rankDiff === 2 && (fromRank === 2 || fromRank === 7) && toRank - fromRank === 2 * forwardDir) {
    const target = chess.get(to as any)
    const middleRank = fromRank + forwardDir
    const middleSquare = String.fromCharCode(97 + fromFile) + middleRank
    const middlePiece = chess.get(middleSquare as any)
    return !target && !middlePiece
  }

  if (fileDiff === 1 && rankDiff === 1 && toRank - fromRank === forwardDir) {
    const target = chess.get(to as any)
    if (target && target.color !== color) return true
  }

  if (flags && flags.includes('e')) {
    return true
  }

  return false
}

function isRevealingMove(move: any, hiddenPiece: HiddenPiece, chess: Chess, color: 'w' | 'b'): boolean {
  const { type: hiddenType } = hiddenPiece
  const { from, to, promotion } = move

  if (hiddenPiece.square !== from) return false

  const isWhiteTurn = color === 'w'

  if (promotion) {
    const fromRank = parseInt(from.charAt(1))
    const toRank = parseInt(to.charAt(1))
    const reachedFinalRank = isWhiteTurn ? toRank === 8 : toRank === 1

    if (reachedFinalRank) {
      if (hiddenType === 'pawn') {
        return false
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

const waiting3min: Player[] = []
const waiting5min: Player[] = []
const games = new Map<string, Game>()
const challenges = new Map<string, { game: Game; challenger: Player }>()

function send(ws: WebSocket, msg: object) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg))
  }
}

function broadcast(game: Game, msg: object, exclude?: Player) {
  if (game.white && game.white !== exclude && game.white.ws.readyState === WebSocket.OPEN) {
    send(game.white.ws, msg)
  }
  if (game.black && game.black !== exclude && game.black.ws.readyState === WebSocket.OPEN) {
    send(game.black.ws, msg)
  }
}

function getOpponent(game: Game, player: Player): Player | null {
  return player.color === 'w' ? game.black : game.white
}

function sendGameState(game: Game, player: Player, includeSecret: boolean = false) {
  const opponent = getOpponent(game, player)
  const isWhite = player.color === 'w'

  const ownHidden = isWhite ? game.whiteHiddenPiece : game.blackHiddenPiece
  const oppHidden = isWhite ? game.blackHiddenPiece : game.whiteHiddenPiece

  const legalMoves = ownHidden && !ownHidden.captured
    ? getHiddenQueenMoves(game.chess, ownHidden.square!, ownHidden, player.color as 'w' | 'b')
    : []

  const allMoves = game.chess.moves({ verbose: true })
  const moves: any[] = allMoves.map(m => ({
    from: m.from,
    to: m.to,
    promotion: m.promotion,
    san: m.san,
  }))

  for (const hqm of legalMoves) {
    if (!moves.some(m => m.from === hqm.from && m.to === hqm.to)) {
      moves.push({ from: hqm.from, to: hqm.to, san: '' })
    }
  }

  send(player.ws, {
    type: 'gameState',
    fen: game.chess.fen(),
    turn: game.chess.turn(),
    moves,
    moveHistory: game.moveHistory,
    isCheck: game.chess.isCheck(),
    isCheckmate: game.chess.isCheckmate(),
    isStalemate: game.chess.isStalemate(),
    isDraw: game.chess.isDraw(),
    timeControl: game.timeControl,
    whiteTime: game.whiteTime,
    blackTime: game.blackTime,
    status: game.status,
    result: game.result,
    drawOfferedBy: game.drawOfferedBy,
    rematchOfferedBy: game.rematchOfferedBy,
    ownHiddenPiece: ownHidden ? {
      square: ownHidden.square,
      type: ownHidden.type,
      revealed: ownHidden.revealed,
      captured: ownHidden.captured,
      lastEvent: ownHidden.lastEvent,
    } : null,
    oppHiddenPiece: oppHidden && (includeSecret || oppHidden.revealed || oppHidden.captured) ? {
      square: oppHidden.revealed || oppHidden.captured ? oppHidden.square : null,
      type: oppHidden.revealed || oppHidden.captured ? oppHidden.type : undefined,
      revealed: oppHidden.revealed,
      captured: oppHidden.captured,
      lastEvent: oppHidden.lastEvent,
    } : null,
    yourColor: player.color,
  })
}

function checkRevelation(game: Game, move: any, moveColor: 'w' | 'b') {
  if (game.whiteHiddenPiece && !game.whiteHiddenPiece.revealed) {
    if (isRevealingMove(move, game.whiteHiddenPiece, game.chess, moveColor)) {
      game.whiteHiddenPiece.revealed = true
    }
  }
  if (game.blackHiddenPiece && !game.blackHiddenPiece.revealed) {
    if (isRevealingMove(move, game.blackHiddenPiece, game.chess, moveColor)) {
      game.blackHiddenPiece.revealed = true
    }
  }
}

function handleMove(game: Game, player: Player, from: string, to: string, promotion?: string) {
  if (game.status !== 'playing') return false
  if (game.chess.turn() !== player.color) return false

  const isWhite = player.color === 'w'
  const secretKey = isWhite ? game.whiteHiddenPiece : game.blackHiddenPiece
  const opponentHidden = isWhite ? game.blackHiddenPiece : game.whiteHiddenPiece

  const isHiddenQueenMove = secretKey && !secretKey.captured && secretKey.square === from

  const isCaptureOpponentHQ = opponentHidden && !opponentHidden.captured && opponentHidden.square === to

  const moveObj: any = { from, to }
  if (promotion) moveObj.promotion = promotion

  if (isHiddenQueenMove) {
    const movingPiece = game.chess.get(from as any)
    if (!movingPiece) return false

    const wasRevealed = secretKey.revealed
    const isRevealing = !wasRevealed && isRevealingMove({ from, to }, secretKey, game.chess, player.color as 'w' | 'b')
    const isHiddenQueenPawnPromotion = movingPiece.type === 'p' &&
      ((player.color === 'w' && parseInt(to.charAt(1)) === 8) || (player.color === 'b' && parseInt(to.charAt(1)) === 1))

    if (isRevealing || isHiddenQueenPawnPromotion) {
      game.chess.remove(from as any)
      game.chess.put({ type: 'q', color: movingPiece.color }, from as any)

      const move: any = { from, to, promotion: 'q' }
      const validMove = game.chess.move(move)
      if (!validMove) {
        game.chess.remove(from as any)
        game.chess.put({ type: movingPiece.type, color: movingPiece.color }, from as any)
        return false
      }

      game.chess.remove(to as any)
      game.chess.put({ type: movingPiece.type, color: movingPiece.color }, to as any)

      secretKey.square = to
      if (!wasRevealed && (isRevealing || isHiddenQueenPawnPromotion)) {
        secretKey.revealed = true
      }
      game.moveHistory = game.chess.history()

      if (isCaptureOpponentHQ) {
        const pieceTypeNames: Record<PieceType, string> = { pawn: 'Pawn', knight: 'Knight', bishop: 'Bishop', rook: 'Rook' }
        const opponentColorName = player.color === 'w' ? 'Black' : 'White'
        opponentHidden.captured = true
        opponentHidden.revealed = true
        opponentHidden.square = null
        opponentHidden.lastEvent = `${opponentColorName}'s Hidden Queen (${pieceTypeNames[opponentHidden.type]}) captured!`
      }

      sendGameState(game, game.white)
      sendGameState(game, game.black)
      checkGameEnd(game)
      return true
    }
  }

  const validMove = game.chess.move(moveObj)
  if (!validMove) return false

  if (isHiddenQueenMove) {
    secretKey.square = to
  }

  if (isCaptureOpponentHQ) {
    const pieceTypeNames: Record<PieceType, string> = { pawn: 'Pawn', knight: 'Knight', bishop: 'Bishop', rook: 'Rook' }
    const opponentColorName = player.color === 'w' ? 'Black' : 'White'
    opponentHidden.captured = true
    opponentHidden.revealed = true
    opponentHidden.square = null
    opponentHidden.lastEvent = `${opponentColorName}'s Hidden Queen (${pieceTypeNames[opponentHidden.type]}) captured!`
  }

  checkRevelation(game, validMove, player.color as 'w' | 'b')
  game.moveHistory = game.chess.history()

  sendGameState(game, game.white)
  sendGameState(game, game.black)
  checkGameEnd(game)
  return true
}

function checkGameEnd(game: Game) {
  if (game.chess.isCheckmate()) {
    game.status = 'finished'
    game.result = game.chess.turn() === 'w' ? 'black' : 'white'
  } else if (game.chess.isStalemate() || game.chess.isThreefoldRepetition() || game.chess.isDraw()) {
    game.status = 'finished'
    game.result = 'draw'
  }
}

function startClock(game: Game) {
  game.lastMoveTime = Date.now()
  const tick = () => {
    if (game.status !== 'playing') return
    const now = Date.now()
    const elapsed = now - game.lastMoveTime
    if (game.chess.turn() === 'w') {
      game.whiteTime = Math.max(0, game.whiteTime - elapsed)
      if (game.whiteTime === 0) {
        game.status = 'finished'
        game.result = 'black'
        sendGameState(game, game.white)
        sendGameState(game, game.black)
        return
      }
    } else {
      game.blackTime = Math.max(0, game.blackTime - elapsed)
      if (game.blackTime === 0) {
        game.status = 'finished'
        game.result = 'white'
        sendGameState(game, game.white)
        sendGameState(game, game.black)
        return
      }
    }
    game.lastMoveTime = now
    setTimeout(tick, 1000)
  }
  tick()
}

function createGame(white: Player, black: Player, timeControl: number): Game {
  const game: Game = {
    id: randomUUID(),
    chess: new Chess(),
    white,
    black,
    whiteHiddenPiece: white.hiddenPiece || null,
    blackHiddenPiece: black.hiddenPiece || null,
    moveHistory: [],
    startTime: Date.now(),
    timeControl,
    whiteTime: timeControl,
    blackTime: timeControl,
    lastMoveTime: Date.now(),
    status: 'setup',
  }
  games.set(game.id, game)
  return game
}

function handleMessage(ws: WebSocket, player: Player, data: any) {
  switch (data.type) {
    case 'joinQueue': {
      const timeControl = data.timeControl === 300000 ? 300000 : 180000
      const queue = timeControl === 300000 ? waiting5min : waiting3min
      player.ready = true
      queue.push(player)
      send(ws, { type: 'queued', timeControl })

      if (queue.length >= 2) {
        const p1 = queue.shift()!
        const p2 = queue.shift()!
        p1.color = 'w'
        p2.color = 'b'
        const game = createGame(p1, p2, timeControl)
        send(p1.ws, { type: 'matched', gameId: game.id, color: 'w', timeControl })
        send(p2.ws, { type: 'matched', gameId: game.id, color: 'b', timeControl })
      }
      break
    }

    case 'leaveQueue': {
      const idx3 = waiting3min.indexOf(player)
      if (idx3 >= 0) waiting3min.splice(idx3, 1)
      const idx5 = waiting5min.indexOf(player)
      if (idx5 >= 0) waiting5min.splice(idx5, 1)
      send(ws, { type: 'leftQueue' })
      break
    }

    case 'createChallenge': {
      const timeControl = data.timeControl === 300000 ? 300000 : 180000
      const challengeId = randomUUID().slice(0, 8)
      player.color = 'w'
      player.ready = true
      const game = createGame(player, { ws: null as any, color: 'b', ready: false }, timeControl)
      challenges.set(challengeId, { game, challenger: player })
      send(ws, { type: 'challengeCreated', challengeId, url: `?challenge=${challengeId}` })
      break
    }

    case 'joinChallenge': {
      const challenge = challenges.get(data.challengeId)
      if (!challenge || challenge.game.black.ws) {
        send(ws, { type: 'error', message: 'Challenge not found or already joined' })
        return
      }
      player.color = 'b'
      player.ready = true
      challenge.game.black = player
      challenges.delete(data.challengeId)
      send(challenge.challenger.ws, { type: 'matched', gameId: challenge.game.id, color: 'w', timeControl: challenge.game.timeControl })
      send(ws, { type: 'matched', gameId: challenge.game.id, color: 'b', timeControl: challenge.game.timeControl })
      break
    }

    case 'selectSecretPiece': {
      const game = games.get(data.gameId)
      if (!game || game.status !== 'setup') return
      if (player.color !== data.color) return

      const square = data.square
      const piece = game.chess.get(square as any)
      if (!piece || piece.color !== data.color || piece.type === 'k' || piece.type === 'q') {
        send(ws, { type: 'error', message: 'Invalid piece selection' })
        return
      }

      const hiddenPiece: HiddenPiece = {
        id: randomUUID(),
        square,
        type: mapPieceType(piece.type),
        revealed: false,
        captured: false,
      }

      if (data.color === 'w') {
        game.whiteHiddenPiece = hiddenPiece
        game.white.hiddenPiece = hiddenPiece
      } else {
        game.blackHiddenPiece = hiddenPiece
        game.black.hiddenPiece = hiddenPiece
      }

      send(ws, { type: 'secretPieceConfirmed', square, type: hiddenPiece.type })

      if (game.whiteHiddenPiece && game.blackHiddenPiece) {
        game.status = 'playing'
        startClock(game)
        sendGameState(game, game.white)
        sendGameState(game, game.black)
      }
      break
    }

    case 'move': {
      const game = games.get(data.gameId)
      if (!game) return
      handleMove(game, player, data.from, data.to, data.promotion)
      break
    }

    case 'offerDraw': {
      const game = games.get(data.gameId)
      if (!game || game.status !== 'playing') return
      game.drawOfferedBy = player.color
      const opponent = getOpponent(game, player)
      if (opponent) send(opponent.ws, { type: 'drawOffered' })
      break
    }

    case 'acceptDraw': {
      const game = games.get(data.gameId)
      if (!game || game.status !== 'playing' || !game.drawOfferedBy) return
      if (player.color === game.drawOfferedBy) return
      game.status = 'finished'
      game.result = 'draw'
      sendGameState(game, game.white)
      sendGameState(game, game.black)
      break
    }

    case 'declineDraw': {
      const game = games.get(data.gameId)
      if (!game) return
      game.drawOfferedBy = undefined
      const opponent = getOpponent(game, player)
      if (opponent) send(opponent.ws, { type: 'drawDeclined' })
      break
    }

    case 'resign': {
      const game = games.get(data.gameId)
      if (!game || game.status !== 'playing') return
      game.status = 'finished'
      game.result = player.color === 'w' ? 'black' : 'white'
      sendGameState(game, game.white)
      sendGameState(game, game.black)
      break
    }

    case 'abort': {
      const game = games.get(data.gameId)
      if (!game || game.status === 'finished') return
      game.status = 'aborted'
      game.abortedBy = player.color
      const opponent = getOpponent(game, player)
      if (opponent) send(opponent.ws, { type: 'aborted', by: player.color })
      send(ws, { type: 'aborted', by: player.color })
      break
    }

    case 'offerRematch': {
      const game = games.get(data.gameId)
      if (!game || game.status !== 'finished') return
      game.rematchOfferedBy = player.color
      const opponent = getOpponent(game, player)
      if (opponent) send(opponent.ws, { type: 'rematchOffered' })
      break
    }

    case 'acceptRematch': {
      const game = games.get(data.gameId)
      if (!game || game.status !== 'finished' || !game.rematchOfferedBy) return
      if (player.color === game.rematchOfferedBy) return

      game.chess = new Chess()
      game.whiteHiddenPiece = null
      game.blackHiddenPiece = null
      game.moveHistory = []
      game.status = 'setup'
      game.result = undefined
      game.drawOfferedBy = undefined
      game.rematchOfferedBy = undefined
      game.whiteTime = game.timeControl
      game.blackTime = game.timeControl
      game.white.hiddenPiece = undefined
      game.black.hiddenPiece = undefined

      sendGameState(game, game.white)
      sendGameState(game, game.black)
      break
    }

    case 'declineRematch': {
      const game = games.get(data.gameId)
      if (!game) return
      game.rematchOfferedBy = undefined
      const opponent = getOpponent(game, player)
      if (opponent) send(opponent.ws, { type: 'rematchDeclined' })
      break
    }

    case 'getState': {
      const game = games.get(data.gameId)
      if (!game) return
      sendGameState(game, player, true)
      break
    }
  }
}

const server = createServer((req: IncomingMessage, res) => {
  if (req.url === '/' || req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain' })
    res.end('ok')
  } else {
    res.writeHead(404)
    res.end()
  }
})

const wss = new WebSocketServer({ server })

wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
  const player: Player = {
    ws,
    color: 'w',
    ready: false,
  }

  ws.on('message', (data: Buffer) => {
    try {
      const msg = JSON.parse(data.toString())
      handleMessage(ws, player, msg)
    } catch (e) {
      console.error('Invalid message:', e)
    }
  })

  ws.on('close', () => {
    const idx3 = waiting3min.indexOf(player)
    if (idx3 >= 0) waiting3min.splice(idx3, 1)
    const idx5 = waiting5min.indexOf(player)
    if (idx5 >= 0) waiting5min.splice(idx5, 1)

    for (const [challengeId, challenge] of challenges) {
      if (challenge.challenger === player) {
        challenges.delete(challengeId)
      }
    }

    for (const [gameId, game] of games) {
      if (game.white === player || game.black === player) {
        const opponent = getOpponent(game, player)
        if (opponent && opponent.ws.readyState === WebSocket.OPEN) {
          send(opponent.ws, { type: 'opponentDisconnected' })
        }
        if (game.status === 'playing' || game.status === 'setup') {
          game.status = 'aborted'
        }
      }
    }
  })

  ws.on('error', (err) => {
    console.error('WebSocket error:', err)
  })

  const pingInterval = setInterval(() => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.ping()
    } else {
      clearInterval(pingInterval)
    }
  }, 25000)

  ws.on('close', () => clearInterval(pingInterval))
})

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Multiplayer server listening on port ${PORT}`)
})