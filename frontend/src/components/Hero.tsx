import type { ReactNode } from 'react'
import { FADE_IN, fadeDelay } from './fade.ts'
import { PickCard, SongCard } from './SongCard.tsx'
import { Tape } from './TapePlayer.tsx'
import type { Song } from './types.ts'

export interface FloatingCard {
  /** A real song; left out for the yellow `????` pick. */
  song?: Song
  /** The card that won it (winner screen). */
  isNew?: boolean
  /** Fades in when it appears, after this many milliseconds; left out, it is just there. */
  fadeIn?: number
  left: number
  top: number
  /** Degrees. Covers are the one place tilt is free: −15° to +17°. */
  rotate: number
  scale: number
  /** Seconds; negative starts the drift part-way, so the cards never move together. */
  delay: number
  duration?: number
  /** In front of the tape. */
  front?: boolean
  /** Popped (winner screen): not there until it floats back in. */
  popped?: boolean
}

interface CoverArtProps {
  tape: {
    left: number
    top: number
    width: number
    progress: number
    year?: number
    /** Spins the reels; they spin unless told otherwise. */
    playing?: boolean
    /** Fades in when it appears, after this many milliseconds; left out, it is just there. */
    fadeIn?: number
  }
  cards: FloatingCard[]
  className?: string
  /** Text placed in the art box (the Home logo and slogan). */
  children?: ReactNode
  /** Makes the cards poppable: called with the card's index and the card when one is pressed. */
  onPop?: (index: number, card: Element) => void
}

const cardStyle = (card: FloatingCard) => ({
  transform: `rotate(${card.rotate}deg) scale(${card.scale})`,
  ...(card.fadeIn !== undefined && fadeDelay(card.fadeIn)),
})

const cardClass = (card: FloatingCard) => (card.fadeIn !== undefined ? FADE_IN : undefined)

/** The cover art on Home, the sign-in error and the winner: a slow-bobbing tape with drifting cards. */
export function CoverArt({ tape, cards, className, children, onPop }: CoverArtProps) {
  return (
    <div className={['jm-hero', className].filter(Boolean).join(' ')}>
      {children}
      {cards.map((card, index) =>
        card.popped ? null : (
          <div
            key={index}
            className={
              onPop ? 'jm-float app-hero__float app-hero__float--pop' : 'jm-float app-hero__float'
            }
            aria-hidden="true"
            data-card={index}
            onPointerDown={
              onPop &&
              ((event) => {
                // The card's own press: not a burst on the screen behind it too.
                event.stopPropagation()
                onPop(index, event.currentTarget.firstElementChild ?? event.currentTarget)
              })
            }
            style={{
              left: card.left,
              top: card.top,
              zIndex: card.front ? 3 : undefined,
              animationDelay: `${card.delay}s`,
              animationDuration: card.duration ? `${card.duration}s` : undefined,
            }}
          >
            {card.song ? (
              <SongCard
                song={card.song}
                isNew={card.isNew}
                className={cardClass(card)}
                style={cardStyle(card)}
              />
            ) : (
              <PickCard className={cardClass(card)} style={cardStyle(card)} />
            )}
          </div>
        ),
      )}
      <Tape
        decorative
        slow
        progress={tape.progress}
        year={tape.year}
        playing={tape.playing}
        width={tape.width}
        className={tape.fadeIn !== undefined ? `app-hero__tape ${FADE_IN}` : 'app-hero__tape'}
        style={{
          left: tape.left,
          top: tape.top,
          ...(tape.fadeIn !== undefined && fadeDelay(tape.fadeIn)),
        }}
      />
    </div>
  )
}
