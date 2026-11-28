/** The pause between the screen opening and the big burst. */
const BURST_MS = 400
/** The pause between the big burst and the first card. */
const FIRST_CARD_MS = 400
/** How far apart the cards start fading in. */
const CARD_GAP_MS = 150
/** However many cards the winner has, they all start fading in within this time. */
const CARDS_SPAN_MS = 1200

/**
 * When each part of the winner screen comes in, in milliseconds: the tape fades in as the screen
 * opens, the big burst goes off shortly after, and then the `cards` fade in one after another in
 * the order they come in: the order the winner got them, so the deciding card last. The
 * scoreboard is just there.
 */
export function entrance(cards: number): { tape: number; burst: number; cards: number[] } {
  const gap = cards > 1 ? Math.min(CARD_GAP_MS, CARDS_SPAN_MS / (cards - 1)) : 0
  return {
    tape: 0,
    burst: BURST_MS,
    cards: Array.from({ length: cards }, (_, i) => BURST_MS + FIRST_CARD_MS + i * gap),
  }
}
