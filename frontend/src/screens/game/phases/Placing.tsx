import { useState } from 'react'
import { Button, Token } from '../../../components/Button.tsx'
import { useTapWord } from '../../../components/useTapWord.ts'
import { useRoomTools } from '../../room/context.ts'
import { slotRange, slotRangeShort } from '../board.ts'
import { BuyButton } from '../components/BuyButton.tsx'
import { MomentPanel } from '../components/MomentPanel.tsx'
import type { Turn } from '../turn.ts'

/** 1 · Placing, its panel: the player on turn taps a gap on the board, then locks it in. */
export default function Placing({ turn }: { turn: Turn }) {
  const { you, name, canActFor, isAway, as, send } = useRoomTools()
  const { game, active, cards, loading } = turn
  const who = name(game.active)
  const acting = canActFor(game.active)
  const away = isAway(game.active)
  // Skipping an away player's turn throws the card away, so it takes a second tap.
  // The tap is remembered per turn, so the next away player's turn starts with one tap again.
  const [skipTapped, setSkipTapped] = useState<number | null>(null)
  const skipping = skipTapped === game.turn_number
  const tap = useTapWord()

  const skip = (
    <Button
      size="xl"
      disabled={active.tokens < 1 || game.deck_remaining === 0 || loading}
      aria-label="Skip song for 1 token"
      onClick={() => turn.draw({ type: 'skip', ...as(game.active) })}
    >
      {loading ? (
        'Loading…'
      ) : (
        <>
          Skip song <Token>1</Token>
        </>
      )}
    </Button>
  )

  return acting ? (
    <MomentPanel phase="Guess" label="Your move" className="game__placing">
      <h1 className="jm-moment__headline">
        {game.slot === null ? `${who}, where does it go?` : `${slotRange(cards, game.slot)}?`}
      </h1>
      <div className="game__decide">
        <Button
          variant="primary"
          size="xl"
          disabled={game.slot === null}
          onClick={() => send({ type: 'lock', ...as(game.active) })}
        >
          {game.slot === null ? `${tap} a gap first` : 'Lock it in'}
        </Button>
        {skip}
        <BuyButton turn={turn} id={game.active} size="xl" />
      </div>
    </MomentPanel>
  ) : away ? (
    <MomentPanel phase="Guess" label={`${who} is away`} className="game__placing">
      <h1 className="jm-moment__headline">{who} is away.</h1>
      <p className="jm-moment__sub">Waiting for {who} to come back.</p>
      <div className="game__decide game__decide--one">
        {you.is_host && (
          <Button
            disabled={loading}
            onClick={() =>
              skipping ? turn.draw({ type: 'skip_turn' }) : setSkipTapped(game.turn_number)
            }
          >
            {loading
              ? 'Loading…'
              : skipping
                ? `${tap} again to throw the card away`
                : `Skip ${who}'s turn`}
          </Button>
        )}
      </div>
    </MomentPanel>
  ) : (
    <MomentPanel phase="Guess" label={`${who}'s move`} className="game__placing">
      <h1 className="jm-moment__headline">
        {game.slot === null
          ? `${who} is placing the card.`
          : `${who} thinks ${slotRangeShort(cards, game.slot)}.`}
      </h1>
      <p className="jm-moment__sub">You can challenge {who}'s decision after it's locked in.</p>
    </MomentPanel>
  )
}
