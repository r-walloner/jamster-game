import { Mark } from '../../../components/SongCard.tsx'
import { useRoomTools } from '../../room/context.ts'
import type { RoomTools } from '../../room/context.ts'
import { guessPicks, pickingItems, revealItems, slotRange, slotRangeShort } from '../board.ts'
import { revealOutcome } from '../phases/reveal.ts'
import type { Turn } from '../turn.ts'
import { Board } from './Board.tsx'
import type { BoardItem } from './Board.tsx'

/** What a phase puts on the board. */
interface BoardContent {
  items: BoardItem[]
  /** "4 of 10" */
  count: string
  label?: string
}

/**
 * The active player's timeline in every phase. It is one Board for the whole turn, whatever the
 * phase, so the row keeps its scroll position and nothing is drawn anew between phases; only the
 * next turn (another timeline) starts a fresh one.
 */
export function GameBoard({ turn }: { turn: Turn }) {
  const tools = useRoomTools()
  const { game } = turn
  const who = tools.name(game.active)
  const content =
    game.phase === 'placing'
      ? placing(turn, tools)
      : game.phase === 'challenging'
        ? challenge(turn, tools)
        : game.phase === 'picking'
          ? guess(turn, tools)
          : reveal(turn, tools)
  return <Board key={game.turn_number} owner={who} {...content} />
}

function count(turn: Turn, tools: RoomTools, cards = turn.cards.length): string {
  return `${cards} of ${tools.room.settings.cards_to_win}`
}

/** The player on turn taps a gap; everyone else sees their pick. */
function placing(turn: Turn, tools: RoomTools): BoardContent {
  const { name, canActFor, as, send } = tools
  const { game, cards } = turn
  const who = name(game.active)
  const items = canActFor(game.active)
    ? pickingItems(cards, [], {
        name: who,
        slot: game.slot,
        onPick: (slot) => send({ type: 'place', slot, ...as(game.active) }),
        gapLabel: (slot) => `Put it here: ${slotRange(cards, slot)}`,
      })
    : pickingItems(cards, game.slot === null ? [] : [{ name: who, slot: game.slot }])
  return { items, count: count(turn, tools) }
}

/** The locked placement, while the others may challenge it. */
function challenge(turn: Turn, tools: RoomTools): BoardContent {
  const { game, cards } = turn
  const items = pickingItems(cards, [{ name: tools.name(game.active), slot: game.slot ?? 0 }])
  return { items, count: count(turn, tools) }
}

/** The challenger taps where the card really goes; the placement and locked guesses are done. */
function guess(turn: Turn, tools: RoomTools): BoardContent {
  const { name, canActFor, as, send } = tools
  const { game, cards, picker } = turn
  const who = name(game.active)
  const guesser = picker ? name(picker.player_id) : '?'
  const picks = guessPicks(game, name)
  const items =
    picker && canActFor(picker.player_id)
      ? pickingItems(cards, picks, {
          name: guesser,
          slot: picker.slot,
          onPick: (slot) => send({ type: 'pick_slot', slot, ...as(picker.player_id) }),
          gapLabel: (slot) => `${guesser}'s guess: ${slotRange(cards, slot)}`,
        })
      : pickingItems(
          cards,
          picker?.slot != null ? [...picks, { name: guesser, slot: picker.slot }] : picks,
        )
  return {
    items,
    count: count(turn, tools),
    label: `${who}'s timeline, ${guesser} is placing the card`,
  }
}

/** The revealed card where it belongs, and a ✓ or ✕ for every placement and guess. */
function reveal(turn: Turn, tools: RoomTools): BoardContent {
  const { game, active, cards } = turn
  const who = tools.name(game.active)
  const result = revealOutcome(game, cards, tools.name)
  if (!result) return { items: pickingItems(cards, []), count: count(turn, tools) }
  const { revealed, kept, winner, before, guesses, at } = result
  const items = revealItems(before, revealed, guesses, winner, kept, at, (tone, guess) => {
    const verdict =
      tone === 'wrong' ? 'wrong' : tone === 'soft' ? `right, but ${who} keeps the card` : 'right'
    return (
      <Mark
        key={guess.id}
        right={tone !== 'wrong'}
        soft={tone === 'soft'}
        initial={guess.name.charAt(0).toUpperCase()}
        label={`${guess.name} ${guess.id === game.active ? 'placed it' : 'guessed'} ${slotRangeShort(before, guess.slot)}: ${verdict}`}
      />
    )
  })
  return {
    items,
    count: count(turn, tools, active.timeline.length),
    label: `${who}'s timeline, with everyone's guesses`,
  }
}
