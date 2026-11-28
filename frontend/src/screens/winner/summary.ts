import type { GamePlayerView, GameView } from '../../api/messages.ts'
import type { Song } from '../../components/types.ts'
import { names, plural } from '../../words.ts'
import { toSong } from '../game/board.ts'
import { byStanding } from '../game/rules.ts'

/** How the game ended, for the winner screen. */
export interface WinnerSummary {
  /** The players best first. */
  rows: GamePlayerView[]
  /** The ids of everyone who won; more than one on a tie. */
  winners: string[]
  /** The card that decided it: the one just revealed if the winner got it, else the last they got. */
  deciding: Song | undefined
  /** The rest of the first winner's timeline, oldest first. */
  rest: Song[]
  /** The ids of the first winner's cards in the order they came, so the deciding card last. */
  cameIn: string[]
  /** "Mara wins!", "Mara and Sam win!" */
  headline: string
  /** The near misses: "The deck ran out. Sam was one card behind." */
  sentence: string
}

export function winnerSummary(
  game: GameView,
  cardsToWin: number,
  name: (id: string) => string,
): WinnerSummary {
  const rows = byStanding(game.players)
  const winners = game.winners.length > 0 ? game.winners : [rows[0].id]
  const champion = game.players.find((p) => p.id === winners[0]) ?? rows[0]
  const timeline = champion.timeline.map(toSong)
  const latest = champion.won[champion.won.length - 1]
  const deciding =
    timeline.find((song) => song.id === game.card?.id) ??
    timeline.find((song) => song.id === latest) ??
    timeline[timeline.length - 1]
  const cameIn = [
    ...champion.won.filter((id) => id !== deciding?.id),
    ...(deciding?.id ? [deciding.id] : []),
  ]

  const headline = `${names(winners.map(name))} ${winners.length === 1 ? 'wins' : 'win'}!`
  const runnerUp = rows.find((p) => !winners.includes(p.id))
  const thrifty = rows
    .filter((p) => !winners.includes(p.id) && p.tokens > 0)
    .sort((a, b) => b.tokens - a.tokens)[0]
  const sentences: string[] = []
  if (champion.timeline.length < cardsToWin) sentences.push('The deck ran out.')
  if (runnerUp) {
    const gap = champion.timeline.length - runnerUp.timeline.length
    const behind =
      gap === 0
        ? `${name(runnerUp.id)} had as many cards, but fewer tokens`
        : `${name(runnerUp.id)} was ${gap === 1 ? 'one card' : `${gap} cards`} behind`
    sentences.push(
      thrifty === runnerUp && gap > 0
        ? `${behind}, with ${plural(thrifty.tokens, 'token')} left over.`
        : `${behind}.`,
    )
  }
  if (thrifty && thrifty !== runnerUp) {
    sentences.push(`${name(thrifty.id)} had ${plural(thrifty.tokens, 'token')} left over.`)
  }

  return {
    rows,
    winners,
    deciding,
    rest: timeline.filter((song) => song !== deciding),
    cameIn,
    headline,
    sentence: sentences.join(' '),
  }
}
