import { Button } from '../../../components/Button.tsx'
import { useTapWord } from '../../../components/useTapWord.ts'
import { useRoomTools } from '../../room/context.ts'
import { slotRange, slotRangeShort } from '../board.ts'
import { MomentPanel } from '../components/MomentPanel.tsx'
import type { Turn } from '../turn.ts'

/** 3 · Challenger's guess, its panel: the challenger taps where the card really goes on the board
    and locks it in. */
export default function Guess({ turn }: { turn: Turn }) {
  const { name, canActFor, as, send } = useRoomTools()
  const { game, cards, picker } = turn
  const guesser = picker ? name(picker.player_id) : '?'
  const acting = picker !== undefined && canActFor(picker.player_id)
  const tokens = game.players.find((p) => p.id === picker?.player_id)?.tokens ?? 0
  const tap = useTapWord()

  return acting && picker ? (
    <MomentPanel phase="Challenger's guess" label={`${guesser}'s guess`} className="game__guess">
      <h1 className="jm-moment__headline">
        {picker.slot === null
          ? `${guesser}, where does it really go?`
          : `${slotRange(cards, picker.slot)}?`}
      </h1>
      <p className="jm-moment__sub">Can you steal the card?</p>
      <Button
        variant="primary"
        size="xl"
        disabled={picker.slot === null || tokens < 1}
        title={tokens < 1 ? 'A guess costs 1 token' : undefined}
        onClick={() => send({ type: 'lock_pick', ...as(picker.player_id) })}
      >
        {picker.slot === null ? `${tap} a gap first` : 'Lock it in'}
      </Button>
    </MomentPanel>
  ) : (
    <MomentPanel phase="Challenger's guess" label={`${guesser}'s guess`} className="game__guess">
      <h1 className="jm-moment__headline">
        {picker?.slot == null
          ? `${guesser} challenged!`
          : `${guesser} thinks ${slotRangeShort(cards, picker.slot)}.`}
      </h1>
      <p className="jm-moment__sub">Can they steal the card?</p>
    </MomentPanel>
  )
}
