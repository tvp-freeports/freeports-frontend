# Distribution

*Status: implemented — image, static archive, GitHub Pages workflow, compose, Helm chart, TrueNAS
app, and the local CI that checks them. Nothing is published: every form is built and checked on
the developer's machine, an image reaches another machine as a file, and the Pages workflow runs
only when started by hand.*

The frontend is installable on its own, by someone who runs no backend: it needs only the URL of
a `freeports-backend` node that its visitors' browsers can reach, and that allows the site's
origin (the backend's CORS setting, any origin by default). The combined stack lives in
`freeports-deploy`.

| Form | Where | Built or checked by |
|---|---|---|
| container image | `Dockerfile` | `make image` → `freeports-frontend:<version>`; `make check-image` |
| image as a file | for a machine without a registry (a NAS) | `make image-save` → `dist/freeports-frontend-<version>-image.tar.gz` |
| static archive | `build/client/` zipped | `make dist` → `dist/portlight-<version>-static.zip` |
| GitHub Pages | `.github/workflows/pages.yml` | started by hand on GitHub |
| compose | `deploy/compose/compose.yaml` | `make check-compose` |
| Helm chart | `deploy/helm/freeports-frontend/` | `make check-helm` |
| TrueNAS app | `deploy/truenas/freeports-frontend/`, TrueNAS catalogue format | `make check-truenas`, `make check-truenas-run`; `make truenas VALUES=…` |

Every form serves the same build; only `config.json` differs ([configuration.md](configuration.md)).
A prefix (`/portlight/`) is a build setting: `make build BASE_PATH=/portlight/`, `make image
BASE_PATH=/portlight/`.

## The image

Two stages: `node:22-alpine` runs `npm ci` (in a layer of its own) and the build;
`nginxinc/nginx-unprivileged:1.28-alpine` serves `build/client/` as user `101` on port `8080`,
with a `HEALTHCHECK` on `/`. The root filesystem can be read-only; `/tmp` is the one writable
place (a `tmpfs` in compose, an `emptyDir` in Kubernetes). Any user id works, which is how TrueNAS
runs it as `568`.

At start the entrypoint writes `config.json` into `/tmp` from two variables, so the image is never
rebuilt for another backend:

| Variable | Becomes |
|---|---|
| `FREEPORTS_API_URL` | `api_url`, the default backend |
| `FREEPORTS_API_NODES` | `nodes`, a JSON array `[{"name": …, "url": …}]`; anything else refuses to start (exit 2) with a message |

With neither set, the build's own `config.json` is served. nginx serves every unknown path as
`index.html` (routes open directly), the hashed `assets/` as immutable, `index.html` and
`config.json` as `no-cache`; `docker stop` sends SIGQUIT, nginx's graceful stop.

## Static archive and GitHub Pages

`make dist` zips the build into `portlight-<version>/`: unzip it on any web server and edit
`config.json`. The server should send `index.html` for unknown paths (nginx: `try_files $uri
/index.html`); where it cannot, `404.html` (a copy) does the same on hosts that serve it, as
GitHub Pages does.

`.github/workflows/pages.yml` builds with `BASE_PATH=/<repository>/` and deploys to Pages. It
runs only from *Actions → Pages → Run workflow*, never on a push, and takes the default backend
URL as an input. The repository's Pages source must be set to *GitHub Actions*.

## Compose

`deploy/compose/compose.yaml` builds the image on first use (`pull_policy: never`): copy
`.env.example` to `.env`, set `FREEPORTS_API_URL` (and optionally `FREEPORTS_API_NODES`), then
`docker compose up -d`. The site is on port 8080 unless `FREEPORTS_FRONTEND_HOST_PORT` says
otherwise.

## Helm

`deploy/helm/freeports-frontend/`: a `Deployment` (read-only root, all capabilities dropped,
`/tmp` an `emptyDir`), a `Service` and an optional `Ingress`. `values.yaml` sets `apiUrl` and
`nodes`, passed to the two variables; a change restarts the pods. The image is not pulled from
anywhere: load it into the cluster's nodes or push it to a registry of your own and set
`image.repository` and `image.pullPolicy`.

## TrueNAS

`deploy/truenas/freeports-frontend/` follows the backend's app (`docs/distribution.md` § TrueNAS in the
freeports-backend repository has the background): TrueNAS'
catalogue format for 25.10 and later, the template library `base_v2_3_17` carried by the app, the
default port **30531** (the backend has 30530). The install form asks for the backend URL, the
nodes of the selector, the user and the port; the container listens on 8080 and the port maps
onto it.

Without publishing anything, it is installed as the backend is:

1. `make image-save`, copy the file to the NAS, there `sudo docker load -i <file>`.
2. Copy `templates/test_values/basic-values.yaml`, write your answers (the backend's URL as the
   visitors' browsers reach it, e.g. `http://nas.local:30530`), `make truenas VALUES=<file>`: it
   renders `dist/freeports-frontend-truenas.yaml`.
3. *Apps → Discover Apps → ⋮ → Install via YAML*, paste that file.

## The local CI

`make ci` runs on any developer's machine and is what a release has to pass: `pre-commit`
(typecheck, Vitest, build), the Playwright suite on recorded answers, then `check`:

- the image starts read-only, turns healthy, serves a deep link as the app, an asset as
  immutable and the `config.json` its variables gave — quotes in a node name included — and
  stops with exit 0; a malformed `FREEPORTS_API_NODES` refuses to start (`scripts/check-image.sh`);
- the chart passes `helm lint --strict` and renders (helm in its official container);
- the compose file is valid;
- the TrueNAS app passes TrueNAS' validator (`scripts/truenas.sh`, a virtual environment in
  `.cache/`), and the compose file TrueNAS renders from `basic-values.yaml` runs as user 568,
  turns healthy, serves those answers and stops cleanly (`scripts/check-truenas-run.sh`).

Nothing needs installing beyond Node, Docker (with compose), git, python3 and zip.
