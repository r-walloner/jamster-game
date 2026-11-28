# Jamster

A private web party game for one friend group: songs from the players' Spotify libraries are placed on timelines by release year.
Decisions, rejected alternatives and Spotify's constraints are in `docs/project-brief.md`; read it before changing the design.
Planned work is in `docs/todo.md`, most urgent first; check it before changing the backend or a screen's fallback, and remove an item when it is done.
The folder map is under "Repository overview" in `README.md`; the design system and screen mock-ups the frontend is built from are in `docs/design/`.
Topic rules load from `.claude/rules/` (frontend, curation, containers).

## Commands

Backend, from `backend/` (reads `.env` in the repo root):

- `uv run fastapi dev`: API on 127.0.0.1:8000 with reload.
- `uv run pytest`: all tests. One test: `uv run pytest tests/test_engine.py -k steals`.
- `uv run ruff format . && uv run ruff check . && uv run pyright`: run before calling a change done.

Frontend, from `frontend/`:

- `npm run dev`: Vite on http://127.0.0.1:5173, proxying `/api`, `/auth` and `/ws` to port 8000.
- `npm run lint && npm run build`: lint, type-check and build.

Containers, from the repo root:

- `docker compose up --build`: both production images, the app on 127.0.0.1:8000.
- `docker compose build`: build both images without needing `.env`.

## Rules

- The app is called Jamster. Keep the Hitster name, branding and look out of all code and design.
- `backend/src/jamster/messages.py` and `frontend/src/api/messages.ts` mirror each other by hand. Change both in the same edit.
- `engine.py` stays pure: no I/O, no clock, no randomness. Every rule change gets a test in `tests/test_engine.py`.
- All SQL goes in `db.py`. There are no migrations: change `SCHEMA`, and say that the database file must be deleted.
- Run exactly one server process. Rooms live in memory.
- Never send Spotify data to an ML model or an LLM; Spotify's developer policy forbids it.
- Before adding a Spotify API call, check that Development Mode still offers it (see Pitfalls in the brief). There is no batch `GET /tracks`, no artist top tracks and no `popularity` field.
- Call MusicBrainz only through `YearResolver`, which keeps to one request per second.
- Logging: game and room events at INFO, as one short readable sentence each (names, not ids); outside calls and refused requests at DEBUG; failures the app survives at WARNING. Don't log the same fact twice. Never log tokens or secrets. Rooms log via `room.log`, which also writes to the room's folder, `data/rooms/<time>-<code>/`.
- Tests never touch the network, and never read `.env`: build settings with `OfflineSettings` from `tests/offline_settings.py`. Use `FakeSpotify` (`tests/fake_spotify.py`) as the `transport` of `create_app`.
- The backend serves no frontend files; Caddy in the frontend image does.
- In `frontend/vite.config.ts`, keep proxy entries in object form. The string shorthand rewrites the Host header, which breaks the Spotify callback URL.
- Check `uv.lock` and `package-lock.json` in whenever dependencies change.
- The README's pictures in `docs/readme/` are rendered from HTML drawn with the design system; the commands are at the top of `hero.html` and `modes.html`. `placing.png` and `reveal.png` are the export's screenshots with corners rounded the same way.
