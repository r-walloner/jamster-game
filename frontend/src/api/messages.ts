// Everything that crosses the WebSocket. Mirrors backend/src/jamster/messages.py by hand:
// change both together.

export interface RoomSettings {
  mode: 'local' | 'remote'
  cards_to_win: number
  starting_tokens: number
  deck_size: number
  strategy: string
  challenge_seconds: number
  next_turn_seconds: number // 0: no automatic next turn
  play_seconds: number // how much of each song plays before the reveal; 0: all of it
}

export interface Library {
  status: 'none' | 'running' | 'done' | 'error'
  detail: string
  tracks: number
}

export interface PlayerView {
  id: string
  name: string
  is_host: boolean
  connected: boolean // false for local players and for players who are away
  local: boolean // a hot-seat player, whom the host plays for
  spotify: boolean
  library: Library | null
  device: string | null
  image_url: string | null // their Spotify profile picture
}

export interface DeckView {
  status: 'none' | 'dealing' | 'error'
  done: number
  total: number
  error: string | null
  order: string[] // while dealing: the player ids in turn order, shuffled up front
  dealt: CardView[] // the starting cards so far, one per player in `order`
}

export interface PlaybackView {
  status: 'idle' | 'starting' | 'playing' | 'failed' | 'stopped' // stopped: the clip is over
  failures: { player_id: string; message: string }[]
  elapsed_ms: number | null // once playing, failed or stopped: how far the song is
  duration_ms: number | null // how much of the song may be heard: the clip until the reveal
}

export interface CardView {
  id: string
  name: string
  artists: string[]
  year: number
  image_url: string | null
}

export interface RevealedCard extends CardView {
  year_source: string
  known_by: string[]
}

export interface GamePlayerView {
  id: string
  tokens: number
  timeline: CardView[]
  won: string[] // the timeline's card ids, in the order they came
}

export interface GameView {
  phase: 'placing' | 'challenging' | 'picking' | 'revealed' | 'finished'
  turn_number: number
  active: string
  deck_remaining: number
  players: GamePlayerView[]
  slot: number | null
  challenges: { player_id: string; slot: number | null; locked: boolean }[]
  passed: string[]
  card: RevealedCard | null
  // bought: the player on turn bought the card instead of guessing
  outcome: { correct: boolean; card_to: string | null; bought: boolean } | null
  named: boolean | null
  winners: string[]
  drawing: boolean // the next card's year is being looked up; draws wait until it is done
  window_left_ms: number | null // while challenging: time left until the window closes
  window_total_ms: number | null // while challenging: how long the window lasts in all
  advance_left_ms: number | null // once revealed: time left until the next turn starts by itself
  // Once revealed: how long this reveal's countdown lasts in all, also once held; null if the
  // next turn waits for a tap. A settings change mid-game applies from the next countdown.
  advance_total_ms: number | null
}

export interface RoomView {
  code: string
  settings: RoomSettings
  strategies: string[]
  players: PlayerView[]
  deck: DeckView
  playback: PlaybackView
  game: GameView | null
}

export interface StateMessage {
  type: 'state'
  you: { player_id: string | null; is_host: boolean; spotify: boolean }
  room: RoomView
}

export interface Device {
  id: string
  name: string
  kind: string
  is_active: boolean
}

/** A burst on the winner screen: where (shares of the screen's width and height), what kind,
    how long a charged one was held (0 to 1), and which floating card a pop popped. */
export interface ConfettiBurst {
  kind: 'trail' | 'charged' | 'pop'
  x: number
  y: number
  power: number
  card: number | null
}

/** Someone else's burst, to draw in their colour. */
export interface ConfettiMessage extends ConfettiBurst {
  type: 'confetti'
  player_id: string
}

export type ServerMessage =
  | StateMessage
  | { type: 'error'; message: string }
  | { type: 'devices'; devices: Device[] }
  | { type: 'playback_test'; ok: boolean; message: string }
  | ConfettiMessage

// The host plays for a local (hot-seat) player by naming them in as_player.
interface Acting {
  as_player?: string
}

export type ClientMessage =
  | { type: 'join'; name: string }
  | { type: 'add_player'; name: string }
  /** Yourself; the host may also rename a hot-seat player. Lobby only. */
  | { type: 'rename'; player_id: string; name: string }
  | { type: 'remove_player'; player_id: string }
  | { type: 'leave_room' | 'close_room' }
  | { type: 'set_settings'; settings: RoomSettings }
  | { type: 'start_game' | 'end_game' }
  | { type: 'get_devices' | 'test_playback' | 'retry_playback' | 'restart_playback' | 'hold_turn' }
  /** Stop the speaker test before its time is up: the player tapped Stop. */
  | { type: 'stop_test' }
  | { type: 'set_device'; device_id: string | null; name: string | null }
  | ({ type: 'place' | 'pick_slot'; slot: number } & Acting)
  | ({ type: 'lock' | 'lock_pick' | 'skip' | 'buzz' | 'pass' | 'buy' } & Acting)
  | { type: 'reveal' | 'next_turn' | 'skip_turn' }
  | { type: 'set_named'; value: boolean }
  /** Not answered with a state. */
  | ({ type: 'confetti' } & ConfettiBurst)

export type Send = (message: ClientMessage) => void
