# Fake data node

A real `freeports-backend` node (its container image) serving an **invented** freeports run, so
that Portlight can be developed and tested without real data.

```sh
npm run fake:up      # writes data/ with generate.py, starts the node on http://localhost:3000
npm run dev          # the site reads http://localhost:3000 by default
npm run fake:down
```

Why a real node and not a mock server: the backend computes every metric, enforces the contract
of `/openapi.json`, answers `503` when an additional file is missing and checks headers and
fingerprints at startup. A mock would have to reimplement all of it and would drift; the real
binary keeps the fake data honest by construction. Python only writes the files.

## The data

`generate.py` (standard library only, fixed seed — the same bytes every time) writes the three
sources: `output/`, `input-db/`, `additional/`. Companies, funds, management companies and banks
are made-up names, so no real company ever appears on a list.

- 4 lists: `OHCHR25`, `DBIO25`, `UNSR25` (target lists, overlapping) and `ARCHIVE23` (not a target).
- 8 banking groups, 8 management companies, ~50 funds in 4 fund groups, ~400 listed holdings.
- The gaps of a real run, each giving a warning or a coverage note: holdings without adjusted
  value; one fund without net assets (fund 17); two without adjusted net assets (9, 33); one
  without fund group (40); funds in USD and a few USD holdings in EUR funds; pension funds
  distributed by two banking groups; one banking group (`Cassa Ponente`) not described.

The input-db fingerprints in `metadata.yaml` and `run.json` are computed with the real recipe, so
the node's consistency check passes.

The image is the one `freeports-backend` builds (`make docker` there → `freeports-backend:dev`);
`FREEPORTS_BACKEND_TAG=0.1.0 npm run fake:up` uses another tag, `FAKE_NODE_PORT` another port.
