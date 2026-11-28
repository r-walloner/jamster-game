import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react'
import type { ConfettiBurst, ConfettiMessage, Send } from '../../api/messages.ts'
import { charged, grand, PARTY, pop, tinted, trail } from '../../components/confetti.ts'
import type { Point } from '../../components/confetti.ts'
import type { Player } from '../../components/types.ts'
import { centreOf, useConfetti } from '../../components/useConfetti.ts'

/** A press that hasn't moved this far, in viewport pixels, is a hold or a click, not a drag. */
const DRAG = 10
/** A press held this long, without moving, starts charging. */
const HOLD_MS = 250
/** Charging is full after this much more. Nothing shows it: the burst on letting go tells. */
const CHARGE_MS = 1250
/** A popped card floats back in after this long. */
const BACK_MS = 2000
/** A drag tells the room where it is at most this often. */
const TRAIL_SEND_MS = 50
/** The opening burst goes off this far down the screen: well below the middle. */
const OPENING_FROM = 0.7
/** Presses on these are theirs, not confetti. */
const CONTROLS = 'button, a, input, select, textarea, label'

const token = (player: Player) => `--player-${player.color}`

interface Press {
  id: number
  start: Point
  time: number
  moved: boolean
  holding: boolean
  timer: number
}

// The game whose opening burst this tab has shown, so coming back to the screen doesn't repeat it.
let opened: string | null = null

interface PartyOptions {
  /** Identifies this game's end: the room code and the last turn. */
  game: string
  /** This device's seat, whose colour its confetti is in; null for a visitor. */
  you: Player | null
  /** The winners, whose colours the opening burst is in. */
  winners: Player[]
  /** When the opening burst goes off, in milliseconds after the screen opens. */
  openingMs: number
  player: (id: string) => Player
  send: Send
  onConfetti: (listener: (message: ConfettiMessage) => void) => () => void
  /** The cover art, for finding a card popped on another screen. */
  art: RefObject<HTMLElement | null>
}

/**
 * The winner screen's confetti. It opens with a big burst from a little below the middle of the
 * screen; then a drag leaves a trail, a hold bursts on letting go, bigger the longer it was, and
 * a floating card pops when pressed and floats back in. A plain click elsewhere does nothing.
 * Every burst goes to the room, and the others' arrive here in their colours; a card popped
 * anywhere pops on every screen.
 */
export function useParty({
  game,
  you,
  winners,
  openingMs,
  player,
  send,
  onConfetti,
  art,
}: PartyOptions) {
  const confetti = useConfetti()
  const [popped, setPopped] = useState<number[]>([])
  // Cards popped at least once: they come back with a quick fade, not their entrance's delay.
  const [returned, setReturned] = useState<number[]>([])
  const press = useRef<Press | null>(null)
  const lastTrail = useRef(0)
  // The popped cards right now, for a pop from the room that arrives between renders.
  const gone = useRef(new Set<number>())
  const timers = useRef(new Set<number>())

  const colours = you ? tinted(token(you)) : PARTY
  const popColour = you ? token(you) : undefined

  const later = (fn: () => void, ms: number) => {
    const timer = window.setTimeout(() => {
      timers.current.delete(timer)
      fn()
    }, ms)
    timers.current.add(timer)
  }

  useEffect(() => {
    const pending = timers.current
    return () => {
      for (const timer of pending) window.clearTimeout(timer)
      pending.clear()
    }
  }, [])

  // The opening burst, once per game in this tab, in the winners' colours.
  const winnerColours = winners.map(token)
  const openingColours =
    winnerColours.length === 1
      ? tinted(winnerColours[0])
      : [...winnerColours, ...winnerColours, '--label', '--mustard']
  const openingKey = openingColours.join(' ')
  useEffect(() => {
    if (opened === game) return
    const timer = window.setTimeout(() => {
      opened = game
      const from = { x: window.innerWidth / 2, y: window.innerHeight * OPENING_FROM }
      confetti.burst(from, grand(openingKey.split(' ')))
    }, openingMs)
    return () => window.clearTimeout(timer)
  }, [game, openingMs, openingKey, confetti])

  const share = (point: Point) => ({
    x: Math.min(1, Math.max(0, point.x / window.innerWidth)),
    y: Math.min(1, Math.max(0, point.y / window.innerHeight)),
  })
  const tell = (burst: Omit<ConfettiBurst, 'x' | 'y'>, at: Point) =>
    send({ type: 'confetti', ...burst, ...share(at) })

  /** Pops card `index` on this screen: a burst at its centre, gone until it floats back. */
  const popCard = (index: number, card: Element, color?: string) => {
    if (gone.current.has(index)) return false
    gone.current.add(index)
    confetti.burst(centreOf(card), pop(color))
    setPopped((list) => [...list, index])
    setReturned((list) => (list.includes(index) ? list : [...list, index]))
    later(() => {
      gone.current.delete(index)
      setPopped((list) => list.filter((i) => i !== index))
    }, BACK_MS)
    return true
  }

  // Other players' bursts, where they made them on their screens, in their colours. The listener
  // is set once; what it does is kept up to date after every render.
  const receive = useRef<(message: ConfettiMessage) => void>(() => {})
  useEffect(() => {
    receive.current = (message) => {
      const sender = player(message.player_id)
      const theirs = tinted(token(sender))
      const at = { x: message.x * window.innerWidth, y: message.y * window.innerHeight }
      if (message.kind === 'trail') confetti.burst(at, trail(theirs))
      else if (message.kind === 'charged') confetti.burst(at, charged(message.power, theirs))
      else if (message.card !== null) {
        const card = art.current?.querySelector(`[data-card="${message.card}"]`)
        const face = card?.firstElementChild
        if (face) popCard(message.card, face, token(sender))
      }
    }
  })
  useEffect(() => onConfetti((message) => receive.current(message)), [onConfetti])

  const handlers = {
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      if ((event.target as Element).closest(CONTROLS)) return
      event.currentTarget.setPointerCapture(event.pointerId)
      const start = { x: event.clientX, y: event.clientY }
      const timer = window.setTimeout(() => {
        if (press.current && !press.current.moved) press.current.holding = true
      }, HOLD_MS)
      press.current = {
        id: event.pointerId,
        start,
        time: performance.now(),
        moved: false,
        holding: false,
        timer,
      }
    },
    onPointerMove: (event: ReactPointerEvent<HTMLElement>) => {
      const current = press.current
      if (!current || current.id !== event.pointerId) return
      const point = { x: event.clientX, y: event.clientY }
      // A charging press may wander without turning into a drag.
      if (current.holding) return
      if (
        !current.moved &&
        Math.hypot(point.x - current.start.x, point.y - current.start.y) > DRAG
      ) {
        current.moved = true
        window.clearTimeout(current.timer)
      }
      if (!current.moved) return
      confetti.burst(point, trail(colours))
      const now = performance.now()
      if (now - lastTrail.current >= TRAIL_SEND_MS) {
        lastTrail.current = now
        tell({ kind: 'trail', power: 0, card: null }, point)
      }
    },
    onPointerUp: (event: ReactPointerEvent<HTMLElement>) => {
      const current = press.current
      if (!current || current.id !== event.pointerId) return
      window.clearTimeout(current.timer)
      press.current = null
      const point = { x: event.clientX, y: event.clientY }
      if (current.holding) {
        const power = Math.min(1, (performance.now() - current.time - HOLD_MS) / CHARGE_MS)
        confetti.burst(point, charged(power, colours))
        tell({ kind: 'charged', power: Math.max(0, power), card: null }, point)
      }
    },
    // Scrolling the scoreboard, or the system taking the touch, ends the press without a burst.
    onPointerCancel: () => {
      if (press.current) window.clearTimeout(press.current.timer)
      press.current = null
    },
  }

  /** CoverArt's `onPop`: this device popped a card. */
  const onPop = (index: number, card: Element) => {
    if (popCard(index, card, popColour)) {
      tell({ kind: 'pop', power: 0, card: index }, centreOf(card))
    }
  }

  return { handlers, popped, returned, onPop }
}
