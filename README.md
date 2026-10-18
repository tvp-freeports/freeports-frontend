# Portlight

The dashboard of [freeports](https://freeports.org): how much of the money in a fund, or held by a
bank through the funds it distributes, ends up in companies named on lists of problematic
activities. Two profiles — **investor** (funds) and **saver** (banking groups) — a comparison
section, and the full traceability of the data.

A static site: it reads every number from a `freeports-backend` node chosen at runtime
(`config.json`, the in-page selector or `?api=`), and computes none of them.

```sh
npm install
npm run fake:up      # a backend node with fake data on http://localhost:3000 (needs Docker and the backend image)
npm run dev          # http://localhost:5173
```

Documentation: [`docs/`](docs/README.md) — profiles and views, configuration, development.
