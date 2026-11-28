import { GameBoard } from './components/GameBoard.tsx'
import { GameScreen } from './components/GameScreen.tsx'
import Challenge from './phases/Challenge.tsx'
import Guess from './phases/Guess.tsx'
import Placing from './phases/Placing.tsx'
import Reveal from './phases/Reveal.tsx'
import { useTurn } from './turn.ts'
import type { Turn } from './turn.ts'

/**
 * The running game: one screen and one board for the whole turn, so the timeline stays put
 * between phases; the phase picks only the moment panel. The finished game is the winner screen.
 */
export default function Game() {
  const turn = useTurn()
  if (!turn) return null
  return <GameScreen turn={turn} panel={panel(turn)} board={<GameBoard turn={turn} />} />
}

function panel(turn: Turn) {
  switch (turn.game.phase) {
    case 'placing':
      return <Placing turn={turn} />
    case 'challenging':
      return <Challenge turn={turn} />
    case 'picking':
      return <Guess turn={turn} />
    default:
      return <Reveal turn={turn} />
  }
}
