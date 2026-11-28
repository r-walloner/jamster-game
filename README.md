<p align="center">
  <img src="docs/readme/hero.png" alt="Jamster: the music game built from your own playlists" width="100%">
</p>

Jamster is a music party game about the songs you actually listen to.
A song plays, and you place it on your timeline by the year it came out.
The songs come from your Spotify library: what you like, what you played recently and what is in your playlists.
Play in one room with the music on a speaker or remotely on a call with the music on everyone's own Spotify.

## How to play

<p align="center">
  <img src="docs/readme/placing.png" alt="Placing a song on the timeline" width="49%">
  <img src="docs/readme/reveal.png" alt="The reveal" width="49%">
</p>

- Everyone starts with one card on their timeline, its year face up.
- On your turn a song plays, and you place its hidden card where you think it belongs on your timeline.
- The others can challenge your decision by spending a token if they think the song belongs in a different spot.
- The card is revealed.
  If you were right, you keep it; if not, a challenger who was right steals it.
- Name the title and artist aloud before revealing the card to earn a token.
  Tokens can be used to skip a song or buy cards outright.
- The first to 10 cards wins.

## Game modes

<p align="center">
  <img src="docs/readme/modes.png" alt="The five game modes: Balanced, Show &amp; Tell, Wildcards, and soon Deep Dive and Nostalgia" width="100%">
</p>

The host picks how the deck is mixed from everyone's libraries:

- **Balanced**: songs most of you know, a fair share from every library, spread over the years, with a few of each player's favourites.
- **Show & Tell**: each player brings the songs that are most their own, the ones they love but others hardly know.
- **Wildcards**: the deep cuts, songs only one of you has and even they barely remember.
- **Deep Dive** (coming soon): one artist, from their first songs to their latest.
- **Nostalgia** (coming soon): songs you loved years ago and haven't played since.

## Setup

### Spotify app

Create an app at https://developer.spotify.com/dashboard.
Spotify's developer policy doesn't allow games, so keep Jamster to your own group.
Every account that plays music needs Spotify Premium.

1. Under Settings, User Management, add each player by name and Spotify email.
   While the app is in Development Mode, only these accounts can sign in, 5 at most.
   
2. Register `https://<your-domain>/auth/callback` as a redirect URI (e.g., `http://127.0.0.1:5173/auth/callback` for development).

Spotify rejects `http://localhost`, so always open `127.0.0.1` on your own machine.

### Configuration

Copy `.env.example` to `.env` in the repository root and fill it in.

| Variable | Meaning |
|---|---|
| `JAMSTER_SPOTIFY_CLIENT_ID`, `JAMSTER_SPOTIFY_CLIENT_SECRET` | The Spotify app's credentials. |
| `JAMSTER_SESSION_SECRET` | A long random string that signs the session cookie (see command below). |
| `JAMSTER_BASE_URL` | The public address on a server, such as `https://jamster.example.com`. Leave it empty on your own machine. |
| `JAMSTER_MUSICBRAINZ_CONTACT` | A URL or email given to the MusicBrainz API, which asks for a contact. |

Generate the session secret with:

```sh
python3 -c "import secrets; print(secrets.token_urlsafe(32))"
```

### Running

From the repository root, this builds and starts two containers, the API and a web server for the app, and serves Jamster on http://127.0.0.1:8000:

```sh
docker compose up -d --build
```

On a server, put an HTTPS reverse proxy in front of `127.0.0.1:8000`, set `JAMSTER_BASE_URL` to its address and register its callback address with Spotify.
The volume `jamster-game-data` keeps the database: logins, the imported libraries and the release years already looked up.
To update, run `git pull` and the same command again.

## Development

The backend is Python with FastAPI and SQLite, the frontend React with Vite.
You need the uv package manager and Node.js to run the app outside of Docker.

Start the backend and the frontend, each in its own terminal, then open http://127.0.0.1:5173:

```sh
# run from backend/
uv run fastapi dev
```

```sh
# run from frontend/
npm install && npm run dev
```

After making changes, run the backend's tests and linters:

```sh
# from backend/
uv run ruff format . && uv run ruff check . && uv run pyright && uv run pytest
```

Lint and type-check the frontend:

```sh
# from frontend/
npm run lint && npm run build
```

### Repository overview

```text
backend/
  src/jamster/        the API: game rules, rooms, Spotify
    curation/         the deck strategies
  tests/              pytest, against a fake Spotify
frontend/src/
  api/                talking to the backend
  components/         reusable building blocks
  screens/            one folder per screen area: home, lobby, game, winner, ...
  styles/             stylesheets
docs/
  design/             the design system and mock-ups
  project-brief.md    initial design decisions
  todo.md             planned features and improvements
```

### Logs and decks

The backend logs each game move by move to `backend/data/jamster.log` (to stdout in the container).
Each room also gets a folder, `backend/data/rooms/<time>-<code>/`, with its own `room.log` and every deck it dealt, as a Markdown report (`deck-1.md`) and as JSON lines (`deck-1.jsonl`), with the reason each song is in it.
The newest 100 room folders are kept.

To try a deck strategy without starting a game:

```sh
# from backend/
uv run python -m jamster.curation balanced --size 60 --seed 2
```

It reads `data/jamster.db` without changing it, and writes the same two files to `data/curation/`.
The strategies are `balanced`, `show_and_tell` and `wildcards`; `--players`, `--set` and the other options are listed by `--help`.

### Other streaming services

Only Spotify is supported (as of November 2026):

- **Deezer** issues no new developer apps, so there is no way to sign players in and read their libraries.
- **YouTube Music** has no official API, and the YouTube Data API gives only liked videos and a player's own playlists, without listening history, ISRCs or release years.
- **Apple Music** has a good library API but needs a paid Apple Developer membership.
