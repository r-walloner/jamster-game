# Jamster

A web party game for one friend group: a song plays, the player on turn places it on their timeline by release year, and the deck is curated from the players' own Spotify libraries.

## Scope

**Purpose.** A private tool for one friend group. Never published.

**Users.** 2 to 10 players per game, of which at most 5 have Spotify connected (Spotify's limit, see Pitfalls). In person: the host's device plays the music and shows the board, and others may join on their phones. Remote: everyone opens the room link in a browser while talking on a Discord call.

**Requirements.**

- Players sign in with Spotify once. The server keeps their login and a copy of their library.
- A deck is curated per group from those libraries, through a pluggable strategy.
- Each card carries the year the song first came out, not the year of a remaster.
- The game follows the Original rules of the card game Hitster ([rules](https://hitstergame.com/de-at/pages/spielregeln-original)): timelines, challenges, tokens, first to 10 cards. Challenges are called during a short countdown after the lock-in (10 seconds by default, set by the host). The countdown runs on every turn, even when nobody has a token to challenge with, so the turn keeps its rhythm and players see a greyed-out Challenge button instead of none. For now only the first to challenge challenges (`Rules.max_challengers`; the engine handles several, in buzz order), and the challenger locks in their slot before the reveal. Buying differs on purpose: instead of a card from the deck at any time, only the player on turn buys, and they buy the card in play instead of locking it in, but not the card that would win the game: buying is a way to catch up, not to finish. It is then revealed, safe from challenges, and naming it still earns a token.
- The server starts each song on the host's Spotify (local mode) or on every connected player's Spotify (remote mode).
- Every player makes their own moves; the host also plays for local players, so a whole game works on one device.
- Naming title and artist is said aloud and confirmed with a tap.
- No Hitster name, branding or look in the app's code or design.

**Non-goals.** Public release. Discord integration. Pro, Expert and co-op variants. Game history and statistics. Typed answers with automatic matching. ML or LLM curation.

## How it works

A player signs in with Spotify, and the server lists their library's sources: liked songs, top songs, recent plays and the playlists they own or collaborate on, which costs one request plus one per 50 playlists. The player ticks the sources that go into the deck, and a background copy fetches only the ticked ones, one source at a time, into the database as tracks plus taste signals ("saved", "rank 3 of top tracks"), each tagged with its source. Unticking a source drops its signals from curation without deleting them, and unticking the one being copied cancels its remaining requests. A host creates a room and others join by link, with or without Spotify. When the host starts the game, the curation strategy the host chose picks the deck from the players' signals at once, using only years already known: MusicBrainz's where cached, else Spotify's. Balanced also mixes in classics from a hand-written list that holds each song's year and Spotify track; the server copies it into the database at startup. Every pick records why it was made, and the dealt deck is written to a file with those reasons. The server remembers when each Spotify player last heard a song in a game (the opening cards dealt onto the timelines don't count), and a song any player in the game heard in the last 7 days goes into a deck only when it can't be filled otherwise, the longest rested first. The year resolver looks up each card's first release year and caches it, but only for the opening cards before the game starts (one per player plus the first song, drawn at random like the rest). Every later card is resolved when it is drawn, so MusicBrainz is asked only about songs that are actually played; the draw waits for that one lookup. The game itself is a pure state machine held in server memory: clients send intents over a WebSocket, the server applies them and sends every client the full new state. The card in play is never sent to clients before the reveal. Whenever the card in play changes, the server tells Spotify to play it on the right accounts, and a failure there shows up in the room as something to retry, without stopping the game.

## Decisions

| Decision | Chosen | Rejected | Why | Reversal cost |
|---|---|---|---|---|
| Game rules | Timeline game with a buzzer for challenges | Buzzer quiz; both as modes | Matches the rules the project is modelled on | High |
| Discord | A plain web link used during a call | Discord Activity; Discord bot | No integration to build; Spotify login inside Discord's iframe is awkward | Medium |
| Local play | Host screen, phones optional, the host plays only for local players | One device only; phones required; the host plays for anyone | Same code path as remote play; a player with their own phone makes their own moves | Low |
| Away players | Their seat stays; on their turn everyone waits, or the host skips it and the card is thrown away; an away challenger's guess is dropped for free | The host plays for them; the skipped card goes to the next player | Playing for someone absent is a third, confusing way out; the next player would have heard the song already | Low |
| Leaving and closing | A guest leaving the lobby frees the seat; the host closes the room from the lobby | Rooms only expire after six empty hours | The lobby shows who's really coming; a closed code stops working at once | Low |
| Backend | Python 3.14, FastAPI | TypeScript on Node | Curation work benefits from Python; matches the prototype | Very high |
| Frontend | React 19 single-page app built with Vite | Svelte; server-rendered HTML with HTMX | User's choice; live shared state needs a component framework | Very high |
| Real-time | One WebSocket per client, full state after every change | Diffs; polling | About ten message types and tiny states; nothing to keep in sync | Medium |
| Storage | SQLite, plain SQL in `db.py` | JSON files; Postgres | Relational data, one writer, no extra service | High |
| Game state | Server memory only | Persisted games | A restart ending a game is acceptable | Medium |
| Playback | Server starts tracks on a device each player picks | Spotify Web Playback SDK in the game tab | Works on every device; the SDK is shaky on iPhone | Low: the SDK would appear as one more device |
| Years | MusicBrainz lookup by ISRC, earliest plausible year wins, Spotify date as fallback | Spotify date only; manual fixes by the host | Spotify dates are often a remaster's | Low |
| When years are looked up | Opening cards before the start, every later card when it is drawn | The whole deck before the start; the whole deck in the background during the game | At one lookup per second a fresh 60-card deck kept everyone waiting a minute, and most of a background run is wasted on songs never played | Low |
| Repeats | A song any player in the game heard in the last 7 days rests, unless the deck can't be filled otherwise; fixed in code | Never repeat until the pool runs out; a score penalty that fades with time; a lobby setting | A second game the same evening gets new songs, favourites may come back after a week, and there is nothing to set | Low |
| Library copy | List the sources at sign-in, copy only the ticked ones, every source (playlists included) ticked when it is first listed, playlists in the order Spotify lists them | Copy the whole library with no way to leave sources out; tick only liked songs, top songs and recent plays at first | A large library took minutes and much of the shared request quota, so a player can untick what shouldn't reach a deck; ticking everything puts a player's whole library in the deck unless they leave something out | Low |
| Artists as sources | Left out of the picker; top artists stay a signal of the top songs | Followed artists with their discographies | No artist top tracks in Development Mode, and album tracks carry no ISRC for the year lookup | Low |
| Curation | Three strategies behind one interface (Strategy pattern), chosen in the lobby: Balanced (default), Show & Tell, Wildcards. Familiarity per player from all signals and the artist; songs merged by ISRC or title and main artist; year shares by square root; equal shares per library | A "known to 65 % of players" rule; one fixed strategy | Track ids rarely match across libraries, the libraries lean heavily to recent years, and different groups want different decks | Low |
| Classics | A hand-written list of about 380 songs with their original years and Spotify tracks, looked up once by a developer command and kept in the repository; 10 % of a Balanced deck | Spotify popularity or editorial playlists; search by year; searching at every startup | Development Mode has neither popularity nor other people's playlists; a written list has trustworthy years; searching 390 songs at startup took 7 minutes of the shared request quota | Low |
| Explaining decks | Each pick carries a `Why`; the deck goes to a JSON-lines file, and each turn's log line says why its song came up | Nothing recorded | Tuning a strategy after a playtest needs to know why a song was in the deck | Low |
| Answers | Said aloud, confirmed by host or active player | Typed and fuzzy-matched | No matching code; fits a party game | Low |
| Access | Spotify sign-in to host, guests join by link | Site password; no restriction | Spotify's allowlist already limits who can sign in | Low |
| Hosting | Two Alpine containers on the existing VM, behind its existing Caddy: Caddy serving the built frontend and proxying to FastAPI, which serves only the API and the WebSocket | One container with FastAPI serving the frontend too; laptop plus tunnel; managed host | User's VM and proxy already exist; small images, each doing one job | Low |
| Local development | Native `fastapi dev` plus Vite; same image via compose to check a build | Dev containers with hot reload | Fast reload, less config | Low |
| Spotify client | Hand-written on `httpx` | `spotipy` | spotipy is synchronous and would block the server | Low |
| Callback URL | `JAMSTER_BASE_URL` in production, the request's Host header when unset | Always configured | Zero config locally on both ports | Low |
| Type checker | pyright | ty | ty is still a 0.0.x beta | Low |

## Complexity budget

Deliberately left out:

- **ORM and migration tool.** Six tables and one developer. `SCHEMA` in `db.py` is applied at startup. After an incompatible change, delete the database; players sign in again.
- **Layered architecture.** One module per responsibility is enough at this size.
- **Generated TypeScript types.** `messages.ts` mirrors `messages.py` by hand.
- **Frontend tests.** The backend end-to-end tests cover the wiring.
- **Job queue, Redis, several workers.** Imports and year lookups are tasks inside the one server process. Rooms live in memory, so there must be exactly one process.
- **Encrypting stored refresh tokens.** The key would sit next to the database.
- **CI.** Solo project, deployed by hand.
- **State library, CSS framework, translations.**
- **Caddy in this repository.** The VM's proxy handles HTTPS.

## Pitfalls

- **Spotify limits this to five accounts and forbids the use.** The Spotify app is in Development Mode: at most 5 users, each added by email in the developer dashboard, and the owner needs Premium. The developer policy forbids games (III.2) and feeding Spotify data to ML models or LLMs (III.14). The realistic consequence for a private tool is that Spotify revokes the app's credentials.
- **Playback fails routinely.** Controlling playback needs Premium on that account, and phone apps drop off the device list when locked. Spotify no longer reports whether an account has Premium. So playback failure is a normal room state with a retry, and the lobby has a "Test playback" button.
- **The Spotify API is narrower than it was in 2024.** In Development Mode there is no batch track lookup, no artist top tracks, no `popularity`, and playlist contents only for playlists the player owns or collaborates on (`/playlists/{id}/items`). The request quota is shared across the developer account, so the importer runs one library at a time and waits out rate limits.
- **A remaster can carry the remaster's year in MusicBrainz too.** The resolver takes the earliest plausible year from MusicBrainz and Spotify, and stores which source won. A row with source `manual` in the `years` table is never overwritten.
- **Vite's proxy shorthand rewrites the Host header.** The backend builds the Spotify callback URL and checks the WebSocket origin from the Host header, so `vite.config.ts` must keep the object form (`{ target: … }`).

## Open questions

- **Tuning the strategies.** The familiarity weights were tuned against one real library. Retune them with `python -m jamster.curation --report familiarity` once several are in.
- **Titles are visible in the Spotify app.** Whoever looks at the playing device sees the answer. The Web Playback SDK would hide it; decide after playing a few games.
- **Wrong years.** There is no screen to correct one; today it takes an SQL update with source `manual`. Decide whether the host needs a button after seeing how often it happens.
- **`httpx` or `httpx2`.** FastAPI's test client now uses `httpx2`, the successor maintained by the Pydantic team. The app still uses `httpx` 0.28. Migrate when `httpx` stops getting fixes.
- **How the VM's Caddy reaches the frontend container.** `compose.yaml` publishes `127.0.0.1:8000`, which suits a Caddy running on the host. A Caddy in Docker needs a shared network instead.
