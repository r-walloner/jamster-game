import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Gap, PickCard, SongCard } from '../../../components/SongCard.tsx'
import type { Song } from '../../../components/types.ts'
import { useDesktop } from '../../../components/useDesktop.ts'
import { useScrollBar } from '../../../components/useScrollBar.ts'
import { withSlots } from '../board.ts'
import type { GuessTone } from '../board.ts'
import { useWheelScrollsSideways } from '../../../components/useWheelScrollsSideways.ts'
import './Board.css'

/** One thing on a board's row, left to right. */
export type BoardItem =
  | {
      kind: 'card'
      song: Song
      isNew?: boolean
      /** Shown where it belongs without being part of this timeline (a stolen or lost card). */
      ghost?: boolean
      mark?: ReactNode
    }
  | { kind: 'pick'; name: string; done?: boolean }
  | { kind: 'gap'; label: string; onPick: () => void }
  /** After the reveal, a guess not on the won card: its mark on a bar in the slot it named. */
  | { kind: 'guess'; tone: GuessTone; mark: ReactNode }

interface BoardProps {
  /** Whose timeline: "Mara". */
  owner: string
  /** "4 of 10" */
  count: string
  items: BoardItem[]
  /** Describes the board for screen readers; defaults to "<owner>'s timeline". */
  label?: string
}

/**
 * The active player's timeline, full width along the bottom, oldest on the left. Cards keep their
 * fixed width; when the row doesn't fit it scrolls sideways with a bar under it (the mouse wheel
 * scrolls it too), and the pick being placed is kept in view.
 *
 * Nothing on it moves between the phases of a turn, unlike the design's Board, which drops the
 * gaps for the challenge and the reveal and spaces the cards wider instead. Here every phase has
 * the same slot between two cards: a gap where one can be picked, else an empty place as wide.
 * The room above the cards for the reveal's marks is always kept, the scroll bar takes none, and
 * a pick is exactly as wide as a card, so the revealed card lands where the pick was.
 */
export function Board({ owner, count, items, label }: BoardProps) {
  const row = useRef<HTMLDivElement>(null)
  // The first position is taken at once; later moves glide.
  const placed = useRef(false)
  // On desktop the row wraps instead of scrolling sideways; only a window too short for every row
  // scrolls it down.
  const desktop = useDesktop()
  const x = useScrollBar(row, 'x')
  const y = useScrollBar(row, 'y')
  const scroll = desktop ? { ...x, overflows: false } : x
  const tall = desktop && y.overflows
  useWheelScrollsSideways(row)

  // Keep the pick being placed in the middle when it moves, or else the revealed card: sideways on
  // the phone, and up or down on a desktop window too short for every row. Before paint, so a
  // board that opens on a reveal (after a reload) shows the card straight away.
  useLayoutEffect(() => {
    const element = row.current
    if (!element) return
    const target =
      element.querySelector<HTMLElement>('.jm-card--mystery:not(.jm-card--pick-done)') ??
      element.querySelector<HTMLElement>('.jm-card--new, .app-card--ghost')
    if (!target) return
    const behavior = placed.current ? 'smooth' : 'instant'
    placed.current = true
    if (!desktop && element.scrollWidth > element.clientWidth) {
      const left = target.offsetLeft + target.offsetWidth / 2 - element.clientWidth / 2
      element.scrollTo({ left, behavior })
    } else if (desktop && element.scrollHeight > element.clientHeight + 1) {
      const box = element.getBoundingClientRect()
      const card = target.getBoundingClientRect()
      const top = element.scrollTop + card.top - box.top + card.height / 2 - box.height / 2
      element.scrollTo({ top, behavior })
    }
  }, [items, desktop])

  const rowClasses = [
    'jm-board__row',
    scroll.overflows && 'jm-board__row--scroll',
    tall && 'app-board__row--tall',
  ]

  return (
    <section className="jm-board" aria-label={label ?? `${owner}'s timeline`}>
      <div className="jm-board__head">
        <h2 className="jm-section">{owner}'s timeline</h2>
        <span className="jm-meta app-board__count">{count}</span>
      </div>
      <div
        ref={row}
        className={rowClasses.filter(Boolean).join(' ')}
        tabIndex={scroll.overflows ? 0 : undefined}
        aria-label={scroll.overflows ? 'Timeline, scrolls sideways' : undefined}
      >
        {withSlots(items).map((item, index) => {
          switch (item.kind) {
            case 'slot':
              return <span key={`slot-${index}`} className="app-board__slot" aria-hidden="true" />
            case 'card':
              return (
                <SongCard
                  key={`card-${item.song.id ?? `${item.song.year}-${item.song.title}`}`}
                  song={item.song}
                  isNew={item.isNew}
                  className={item.ghost ? 'app-card--ghost' : undefined}
                  mark={item.mark}
                />
              )
            case 'pick':
              return <PickCard key={`pick-${item.name}`} name={item.name} done={item.done} />
            case 'gap':
              return <Gap key={`gap-${index}`} label={item.label} onClick={item.onPick} />
            case 'guess':
              return (
                <span
                  key={`guess-${index}`}
                  className={`app-board__slot app-board__guess app-board__guess--${item.tone}`}
                >
                  {item.mark}
                </span>
              )
          }
        })}
      </div>
      {/* Drawn over the bottom of the row (Board.css), so it takes no room of its own. */}
      {scroll.overflows && (
        <div className="jm-board__scrollbar" aria-hidden="true">
          <span style={{ width: `${scroll.share * 100}%`, left: `${scroll.start * 100}%` }} />
        </div>
      )}
    </section>
  )
}
