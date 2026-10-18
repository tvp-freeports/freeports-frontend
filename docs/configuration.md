# Configuration

*Status: implemented (`app/config/`; the container entrypoint in `deploy/image/`).*

The site is static, so its configuration is read by the browser at startup, not baked into the
build. The same build serves any backend.

## Where the backend URL comes from

The first that gives a value wins:

| Order | Source | Who sets it |
|---|---|---|
| 1 | `?api=<url>` in the page URL | anyone sharing a link to a specific node |
| 2 | the backend picked in the UI (remembered in the browser's `localStorage`) | the visitor |
| 3 | `api_url` in `config.json` next to `index.html` | whoever hosts the frontend |
| 4 | `http://localhost:3000` | development default |

## `config.json`

```json
{
  "api_url": "https://data.example.org",
  "nodes": [
    { "name": "Example node", "url": "https://data.example.org" },
    { "name": "Another node", "url": "https://freeports.another.org" }
  ]
}
```

| Field | Meaning |
|---|---|
| `api_url` | the default backend |
| `nodes` | optional; backends offered in the UI selector |

- **Container image:** the entrypoint writes `config.json` from `FREEPORTS_API_URL` and
  `FREEPORTS_API_NODES` (JSON array) before starting the web server, so the image never needs
  rebuilding.
- **GitHub Pages or any static host:** edit `config.json` in the published files.
- If `config.json` is missing or unreadable, the site falls back to the next source and says so.

The backend must allow the frontend's origin in its CORS setting (default: every origin).

## Routing on static hosts

Routes must work when opened directly, so URLs are plain paths (`/investor/funds/12?lists=…`) and
the build writes `404.html`, a copy of `index.html`: hosts without a fallback to `index.html`
(GitHub Pages) serve it for any unknown path, and the site routes from there. nginx needs
`try_files $uri /index.html`. To serve the site under a prefix (`/<repo>/` on Pages), build with
`BASE_PATH=/<repo>/ npm run build`; `config.json` is then read from that prefix.

The page URL also carries the state worth sharing: `api` (the node, when it is not the default) and
`lists` (the selection; absent means every target list). Every internal link keeps both.
