# Development

*Status: implemented.*

## Stack

| Piece | Choice | Note |
|---|---|---|
| framework | React Router v7 in **SPA mode** (`ssr: false`) | was SSR; switched because the site must be static |
| language | TypeScript | |
| charts | Plotly (`react-plotly.js`), a partial bundle | the full bundle is ~3 MB |
| styling | Tailwind CSS | |
| API types | generated from the backend's `/openapi.json` | a contract mismatch shows up as a type error |

## Commands

```sh
npm run dev           # http://localhost:5173, reads http://localhost:3000 unless ?api= says otherwise
npm run fake:up       # a backend node with fake data on :3000 (dev/fake-node/README.md); fake:down
npm run typecheck     # react-router typegen && tsc
npm test              # Vitest, ~3 s
npm run e2e           # Playwright on the built site, recorded answers, desktop and phone
npm run build         # build/client/: the whole site, static
npm run gen:api -- http://localhost:3000   # regenerate app/api/schema.d.ts from a node
```

## Layout of `app/`

| Path | What |
|---|---|
| `routes/` | one module per page; `shell.tsx` is the frame (header, list selector, node, footer) and loads what every page shares |
| `api/` | `schema.d.ts` (generated), `types.ts` (names for it), `client.ts` (one function per view, `ApiError`), `context.ts` (what a loader needs) |
| `config/` | where the backend URL comes from: `resolve.ts` (pure), `runtime.ts` (browser) |
| `charts/` | `Plot.tsx` (theme, lazy partial Plotly bundle), `palette.ts`, `charts.tsx` (every chart) |
| `ui/` | components shared by pages; `DataTable.tsx` sorts, filters and exports CSV |
| `i18n/` | every user-visible string (`en.ts`); a translation is a new file of the same shape |
| `format.ts`, `select.ts`, `state.ts`, `csv.ts` | pure helpers, each with its `.test.ts` |

Loaders are React Router `clientLoader`s: the URL drives them, so changing `lists` refetches the
page's views, while the shell keeps the run's traceability until the node changes. A view the
node cannot answer (`503`) is caught with `optional()` and the page explains what is missing.

## Testing

| Level | Tool | What |
|---|---|---|
| unit / component | **Vitest** + Testing Library | mapping of API answers, formatting of amounts and percentages, configuration resolution order, every component's empty/503/partial-coverage states |
| end-to-end | **Playwright** | the real built site in headless browsers. By default against **recorded backend answers** (route interception with fixture JSON), so the suite does not need a backend; with `E2E_API_URL` set, against a live backend node |

Why Playwright for debugging too: it drives the real browser, gives screenshots and a trace viewer
(every network call, DOM snapshot and console message of a failing run), and `--ui` mode lets you
step through a scenario — the right tool for a site whose bugs are mostly *what the browser shows
for a given API answer*.

Fast tests (Vitest) run on every commit; Playwright runs on request and in CI.

The recorded answers are `e2e/fixtures/<test>.har`, one per test (a recording context rewrites
its whole file when it closes, so tests cannot share one). To record them again after a backend
or test change: `npm run fake:up`, then `E2E_RECORD=1 npx playwright test --project=desktop`. To
test against a live node: `E2E_API_URL=https://… npm run e2e`. A failing run leaves a trace:
`npx playwright show-trace test-results/<test>/trace.zip`.

## Gotchas

- **SPA mode still needs `@react-router/node` and `isbot` in `dependencies`** (not
  `devDependencies`): the build prerenders `index.html` with them, and React Router looks for them
  there only. Nothing of them reaches the static site.
- **Plotly's sources expect Node's `global`**: the partial bundle (`plotly.js/lib/*`) is imported
  from source, so `vite.config.ts` defines `global` as `globalThis` and pre-bundles those modules.
- **Plotly reads numeric-looking category labels as numbers**: a bar chart whose categories are
  fund IDs needs `type: "category"` on its axis, or the bars land on a number line out of order.
- **A controlled checkbox driving the URL must keep its own pending state**: React Router
  navigates in a transition, so without it the box snaps back until the loader answers.
- The Plotly chunk is ~445 kB gzipped and loads only with the first chart.

## Distribution

Container image, static archive, GitHub Pages, compose, Helm and TrueNAS, and the local CI that
checks them: [distribution.md](distribution.md).
