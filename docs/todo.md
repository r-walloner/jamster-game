# To-dos

What is planned but not built yet, most urgent first.
Remove an item once it is done.

## Before version 1

- **Keep the screen on during a game.**
  A phone that locks mid-turn loses its socket, so its player shows as away and misses the challenge window; an iPhone locks after 30 seconds by default.
  While the room is past the lobby (dealing, game, winner), hold a screen wake lock (`navigator.wakeLock.request('screen')`), with no prompt and no button.
  The browser drops the lock whenever the page is hidden, so request it again on `visibilitychange` once the page is visible.
  Release it in the lobby and when leaving the room.
- **Retry when reconnecting.**
  `useRoom.ts` retries every second and gives up after 10 tries, which a phone waking from sleep can use up before its network is back.
  Make the delay between tries longer, a few seconds, and give the "Getting you back in…" pop-up (`screens/room/Reconnecting.tsx`) a Retry button that reconnects at once.
- **Don't let MusicBrainz stall the game.**
  A card's year is looked up when the card is drawn, and a slow or broken MusicBrainz holds up every draw:
  - The lookup in `years.py` uses the shared HTTP client's 15-second timeout (`web.py`); give it a timeout of a few seconds of its own, after which Spotify's year is used, as for any failed lookup.
  - A 200 whose body isn't the expected JSON raises in `_lookup` (`resp.json()["recordings"]`) instead of counting as a failed lookup.
  - `_advance_later` in `rooms.py` catches only `RoomError` and `RuleError`, so any other error in the draw silently stops the automatic next turn, and the countdown sits at 0 until the host taps Next song.
- **Only songs from the players' libraries.**
  The deck is built from the players' own songs, which is the point of the game, and the strategies work without filling in classics.
  Drop the classics list:
  - `classics.py`, `classics.json` and `tests/test_classics.py`;
  - the `classics` table, the `classic` year source and `found_classics`/`replace_classics` in `db.py`, and the startup sync in `web.py`;
  - `JAMSTER_CLASSICS_FILE` (`config.py`, `.env.example`, the Configuration table in `README.md`);
  - Balanced's classics share and top-up (`curation/balanced.py`), `classic` on songs and pools (`curation/songs.py`, `deck.py`), the `classic` reason of a `Why` (`models.py`), and the classics in the report and the curation command;
  - the docs: the Balanced row and the Classics bullet under Deck strategies, the Classics decision in `docs/project-brief.md`, and the classics line in `CLAUDE.md`.

  The schema changes, so the database file must be deleted.

## Small fixes and polish

- **One tap per move.**
  Lock it in (`phases/Placing.tsx`), Challenge (`phases/Challenge.tsx`) and the challenger's Lock it in (`phases/Guess.tsx`) don't wait for the server's answer, so a double tap sends the move twice and the second is refused, such as "The time to challenge is over" right after a challenge went through.
  Lock them until the next state arrives, as the buttons that draw a card already do (`drawSentAt` in `screens/game/turn.ts`).
  Also set `touch-action: manipulation` on the app, so a double tap doesn't zoom on iOS.
- **No blue box on tapped buttons.**
  Android Chrome draws its blue tap highlight over buttons while they are pressed.
  Set `-webkit-tap-highlight-color: transparent`, and keep the buttons' own pressed and focus styles.
- **Back closes the pop-up.**
  Pop-ups and sub-screens in a room are component state (`screens/room/Room.tsx`), so Android's back button or gesture leaves the room instead of closing them, and the player shows as away.
  Push a history entry while one is open, and close it on `popstate`.

## Feature ideas

- **Where the song came from, in a pop-up.**
  The Reveal panel already shows which players have the song in their library (`known_by`).
  Tapping that line, or a Details button next to it, should open a dialog that tells the whole story in plain words, per player: liked, in which playlists (by name), how high in their top songs and over which time span, and how often played lately, or only that they know other songs by the artist.
  It should also say why the deck mix picked it: as one of the songs the group knows, as a signature song of one player, or as a wildcard.
  The server has all of this already: the card's `Why` from curation (`models.py`), with every player's familiarity and evidence.
  Only the playlist names are missing; the signals keep just the number of playlists, so the names need a lookup in `db.py`, from `track_signals` and `sources`.
  `RevealedCard` in `messages.py` and `messages.ts` would carry the details, and only after the reveal, since a playlist's name can give the year away.
  Never show the strategy's raw score; it means nothing to the players.

Two more deck strategies:

- **Deep Dive: one artist.**
  The host picks an artist, and the deck is that artist's songs: the players' own, plus songs fetched for the game.
  It needs an artist picker in the lobby, and suggestions of artists the whole group knows well whose songs span many years.
  It also needs a fetch step before curation, about 5 to 10 requests per game: `GET /search` for `artist:"…"` (10 tracks per request, with ISRCs), and `GET /artists/{id}/albums` with albums and singles only, for the artist's own release years.
  It should take 2 or 3 songs per album at most, because songs from the same year are free placements.
- **Nostalgia: songs liked long ago.**
  Songs a player liked years ago and no longer plays: an old `added_at`, and in no top list or recent plays.
  The reveal could say "Robin liked this in 2018".
  It needs the `added_at` of liked songs and playlist entries, which the importer already receives but does not store, so it means a schema change and a fresh database.

One thing is left out on purpose: the deck can't be fed from the artists a player follows.
Development Mode has no artist top tracks, and album tracks come without the ISRC the year lookup needs, so an artist's songs would cost many requests and still lack years.
