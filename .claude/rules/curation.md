---
paths:
  - "backend/src/jamster/curation/**"
  - "backend/src/jamster/deck.py"
  - "backend/src/jamster/classics.py"
  - "frontend/src/screens/settings/options.ts"
---

# Deck strategies

- Curation strategies are `CurationStrategy` subclasses in `curation/`, dataclasses whose fields are their parameters, registered in `curation.STRATEGIES` and named in `frontend/src/screens/settings/options.ts`.
- `rules()` and `scores()` explain a strategy in the Markdown report; keep them in step with `curate`.
- Strategies stay pure and make no year lookups: they use cached years, else Spotify's.
- Every pick carries a `Why`.
- A song a player in the game heard in the last `REST_DAYS` days (`curation/songs.py`) goes into a deck only when it can't be filled otherwise. `fill` handles that, so pick through `fill`; a strategy that fills from several rankings passes `rested=False` to all but the last, as Balanced does.
- Try a strategy against the real database with `uv run python -m jamster.curation <strategy>` from `backend/`; it opens `data/jamster.db` read-only and writes a report to `data/curation/`.
- The classics (`classics.py`, `classics.json`) are due to be removed (see `docs/todo.md`). Until then, after adding songs to the list, run `uv run python -m jamster.classics` to look up their tracks.
