# Portlight — specification

*Status: implemented (`app/`) — the four sections, the runtime configuration, unit and end-to-end
tests, and every form of distribution.* It replaces the
first prototype: one dashboard, a bubble chart and a table, API URL hard-coded.

## What it is

A dashboard that answers, for two different audiences, one question: **how much of this money ends
up in companies named on lists of ethically problematic activities?** It reads every number from a
`freeports-backend` node and never computes its own metrics
(`docs/metrics.md` in the `freeports-backend` repository).

## Hard constraints

- **A static site.** The build is plain HTML, JS and CSS; all code runs in the browser. It can be
  hosted on GitHub Pages, nginx, any object store — no Node server at runtime.
- **Independent from the backend.** A frontend node and a backend node are installed and run
  separately, possibly by different people. The backend URL is chosen at runtime, never at build
  time ([configuration.md](configuration.md)).
- **Traceability in plain sight.** What produced the data — freeports engine, format repository and its version (`package.yaml`), input
  database version, lists, market-value date — is always visible, and every holding points to the
  report page it was read from.

## Pages

| Page | Covers |
|---|---|
| [profiles-and-views.md](profiles-and-views.md) | The two profiles, the comparison section, every chart and table, traceability display |
| [configuration.md](configuration.md) | How the backend URL is chosen; the runtime `config.json` |
| [development.md](development.md) | Stack, commands, layout of `app/`, testing (Vitest, Playwright), gotchas |
| [distribution.md](distribution.md) | Image, static archive, Pages, compose, Helm, TrueNAS, local CI |
