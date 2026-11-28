import { useCallback, useEffect, useRef, useState } from 'react'
import type {
  ClientMessage,
  ConfettiMessage,
  Device,
  ServerMessage,
  StateMessage,
} from './messages.ts'

// Close codes sent by the backend (web.py and rooms.py).
const NO_SESSION = 4401
const NO_SUCH_ROOM = 4404
const LEFT_ROOM = 4200
const ROOM_CLOSED = 4410
const RECONNECT_MS = 1000
/** After this many failed reconnects in a row, stop and offer a reload. */
const MAX_ATTEMPTS = 10

/** `left`: this browser left the room. `closed`: the host closed it. */
export type Connection = 'connecting' | 'open' | 'not_found' | 'failed' | 'left' | 'closed'

export interface Notice {
  ok: boolean
  text: string
}

/** The answer to `test_playback`: whether the test song started. */
export interface PlaybackTest {
  ok: boolean
  message: string
}

/** The live connection to one room: the latest state from the server, and a way to send. */
export function useRoom(code: string) {
  const [state, setState] = useState<StateMessage | null>(null)
  const [connection, setConnection] = useState<Connection>('connecting')
  const [attempt, setAttempt] = useState(0)
  const [devices, setDevices] = useState<Device[] | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [playbackTest, setPlaybackTest] = useState<PlaybackTest | null>(null)
  // When the song in play started, on this browser's clock. Set from the server's `elapsed_ms`
  // only when the playback status changes (and on the first state after connecting), so the
  // other states, late by the network's delay, don't nudge the tape back.
  const [songStart, setSongStart] = useState(() => Date.now())
  const socket = useRef<WebSocket | null>(null)
  // Who hears about other players' confetti: the winner screen, while it's open.
  const confetti = useRef<((message: ConfettiMessage) => void) | null>(null)

  useEffect(() => {
    let stopped = false
    let retry: number | undefined
    let failures = 0
    let playback = ''

    const connect = () => {
      playback = ''
      const scheme = location.protocol === 'https:' ? 'wss' : 'ws'
      const ws = new WebSocket(`${scheme}://${location.host}/ws/rooms/${code}`)
      socket.current = ws
      ws.onopen = () => {
        failures = 0
        setAttempt(0)
        setConnection('open')
      }
      ws.onmessage = (event) => {
        const message = JSON.parse(event.data) as ServerMessage
        if (message.type === 'state') {
          const { status, elapsed_ms } = message.room.playback
          if (status !== playback && elapsed_ms !== null) setSongStart(Date.now() - elapsed_ms)
          playback = status
          setState(message)
        } else if (message.type === 'devices') setDevices(message.devices)
        else if (message.type === 'error') setNotice({ ok: false, text: message.message })
        else if (message.type === 'confetti') confetti.current?.(message)
        else setPlaybackTest({ ok: message.ok, message: message.message })
      }
      ws.onclose = (event) => {
        if (stopped) return
        if (event.code === NO_SUCH_ROOM) return setConnection('not_found')
        if (event.code === LEFT_ROOM) return setConnection('left')
        if (event.code === ROOM_CLOSED) return setConnection('closed')
        // A missing session cookie is fixed by loading the page again.
        if (event.code === NO_SESSION) return location.reload()
        failures += 1
        setAttempt(failures)
        if (failures >= MAX_ATTEMPTS) return setConnection('failed')
        setConnection('connecting')
        retry = window.setTimeout(connect, RECONNECT_MS)
      }
    }

    connect()
    return () => {
      stopped = true
      window.clearTimeout(retry)
      socket.current?.close()
    }
  }, [code])

  const send = useCallback((message: ClientMessage) => {
    if (socket.current?.readyState === WebSocket.OPEN) socket.current.send(JSON.stringify(message))
    else setNotice({ ok: false, text: 'Not connected. Reconnecting…' })
  }, [])

  const dismissNotice = useCallback(() => setNotice(null), [])

  /** Hands other players' confetti to `listener` until the returned function is called. */
  const onConfetti = useCallback((listener: (message: ConfettiMessage) => void) => {
    confetti.current = listener
    return () => {
      if (confetti.current === listener) confetti.current = null
    }
  }, [])

  return {
    state,
    connection,
    attempt,
    devices,
    notice,
    dismissNotice,
    playbackTest,
    songStart,
    send,
    onConfetti,
  }
}
