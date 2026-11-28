---
paths:
  - "backend/Dockerfile"
  - "frontend/Dockerfile"
  - "compose*.yaml"
  - "frontend/Caddyfile"
  - "frontend/index.html"
---

# Containers

- Two Alpine images, each built in two stages: `jamster-game-backend` (FastAPI) and `jamster-game-frontend` (Caddy).
- `frontend/Caddyfile` serves the built app and proxies `/api`, `/auth`, `/ws` and `/healthz` to the backend, passing the browser's Host through. It renders `index.html` as a template, so the link preview's `og:image` names the host it was requested from.
- Smoke test of the images with dummy credentials, on port 8765, after `docker compose build`:

  ```sh
  docker network create jamster-smoke
  docker run --rm -d --name jamster-smoke-backend --network jamster-smoke --network-alias backend \
    -e JAMSTER_SPOTIFY_CLIENT_ID=x -e JAMSTER_SPOTIFY_CLIENT_SECRET=x \
    -e JAMSTER_SESSION_SECRET=x jamster-game-backend
  docker run --rm -d --name jamster-smoke-frontend --network jamster-smoke \
    -p 127.0.0.1:8765:8080 jamster-game-frontend
  curl -sf --retry 40 --retry-all-errors --retry-delay 1 http://127.0.0.1:8765/healthz
  docker stop jamster-smoke-frontend jamster-smoke-backend && docker network rm jamster-smoke
  ```
