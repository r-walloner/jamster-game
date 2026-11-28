---
paths:
  - "frontend/**"
---

# Frontend

## Where code goes

- `screens/` has one folder per area of the design's screen boards; a screen folder holds its screens at the top: each design board, dialogs included, with its `.css`.
- A specialised composite only one screen folder uses goes in that folder's `components/` subfolder, even when the design system defines it (`game/components/` holds MomentPanel, Board and MiniScoreboard). Once a second screen folder needs it, it moves to `src/components/`. A generic building block goes in `src/components/` even with one user.
- Design-system components keep the name of their `docs/design/system/components/<Name>` folder wherever they live.
- `.tsx` files render; `.ts` files hold the logic, as pure functions over the state or hooks, with no JSX. Game rules the screens need ahead of the server are in `screens/game/rules.ts`.
- Logic stays in the folder of the screen it serves; other folders import it from there. Only app-wide code sits at the top of `src/`.
- `src/components/` never imports from `screens/` or `api/` and never reads the room context.

## The room

- Inside `/room/:code` the room state picks the screen (`screens/room/Room.tsx`); sub-screens (settings, playback, library) and pop-ups (add player, menu, scoreboard) are component state there, not routes.
- `game/` renders one game screen and one board (`components/GameBoard.tsx`) for the whole turn, so the timeline stays put between phases; the phase picks only the moment panel, from `game/phases/`.
- `screens/confetti/ConfettiLab.tsx` tries every confetti effect outside a room. It has no route: add one in `main.tsx` while tuning the effects, and take it out again.

## Styles and assets

- `src/styles/tokens.css` and `jamster.css` are copies of `docs/design/system/tokens.css` and `components/bundle.css`; re-copy them when the system changes, but keep `jamster.css` without the system's Google Fonts `@import` (`index.html` loads the fonts).
- `app.css` holds the app's own additions. `desktop.css` is the app's conversion of the system's `components/desktop.css`, keyed off the `.jm-desktop` root class over the `jm-` markup.
- `frontend/public/` holds copies of `docs/design/app-assets/export/` minus the two files for pasting; re-copy them when the assets are regenerated. Their `<head>` tags are in `index.html`.

## Desktop layouts

- `components/AppFrame.tsx` switches to them in a window at least 1200 × 640 (no zoom, `.jm-desktop` on the app; `useDesktop()` for the rare script that needs to know).
- Each screen's desktop rules go at the end of its own `.css`, under `.jm-desktop`; markup only desktop shows is rendered always and hidden on the phone. See `docs/design/system/components/Desktop/README.md`.
