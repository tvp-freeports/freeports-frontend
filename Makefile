# freeports-frontend — development targets.
#
# Naming rule, as in the rest of the workspace: `<what>` alone does everything of that kind,
# `<what>-<which>` one slice of it. `make help` lists every target with the comment after its `##`.
# npm scripts do the work; this file only gathers them with the distribution checks.

NPM ?= npm
# The container engine; podman works for `image`, `image-save` and `check-image`.
CONTAINER ?= docker
VERSION := $(shell node -p "require('./package.json').version")
IMAGE ?= freeports-frontend:$(VERSION)
# A prefix to serve the site under, e.g. BASE_PATH=/portlight/ (both slashes).
BASE_PATH ?= /
# helm runs in its official container: nothing to install.
HELM ?= $(CONTAINER) run --rm -v $(CURDIR)/deploy/helm:/charts:ro -w /charts alpine/helm:3.18.4
DIST = dist

.PHONY: help install dev typecheck test e2e build pre-commit image image-save dist check \
        check-image check-helm check-compose check-truenas check-truenas-run truenas ci clean

help: ## list the targets
	@grep -hE '^[a-zA-Z0-9_-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-18s %s\n", $$1, $$2}'

install: ## dependencies, exactly as locked
	$(NPM) ci

dev: ## development server on http://localhost:5173 (a backend: npm run fake:up)
	$(NPM) run dev

typecheck: ## react-router typegen && tsc
	$(NPM) run typecheck

test: ## Vitest units, fast
	$(NPM) test

e2e: ## Playwright on the built site, recorded backend answers, desktop and phone
	$(NPM) run e2e

build: ## the static site in build/client/
	BASE_PATH=$(BASE_PATH) $(NPM) run build

pre-commit: typecheck test build ## the fast gate for a commit hook

image: ## container image freeports-frontend:<version>, built locally, never pushed
	$(CONTAINER) build --build-arg BASE_PATH=$(BASE_PATH) -t $(IMAGE) .

image-save: image ## the image as a file, to `docker load` on another machine (a NAS)
	mkdir -p $(DIST)
	$(CONTAINER) save $(IMAGE) | gzip > $(DIST)/freeports-frontend-$(VERSION)-image.tar.gz

dist: build ## the static site as an archive: unzip on any web server, edit config.json
	mkdir -p $(DIST)
	rm -rf $(DIST)/portlight-$(VERSION) $(DIST)/portlight-$(VERSION)-static.zip
	cp -r build/client $(DIST)/portlight-$(VERSION)
	cd $(DIST) && zip -qr portlight-$(VERSION)-static.zip portlight-$(VERSION) && rm -rf portlight-$(VERSION)
	@echo "$(DIST)/portlight-$(VERSION)-static.zip"

check: check-image check-helm check-compose check-truenas check-truenas-run ## every deployment form works

check-image: image ## the image serves the app and the configuration it is given, stops cleanly
	CONTAINER=$(CONTAINER) scripts/check-image.sh $(IMAGE)

check-helm: ## helm lint and render the chart
	$(HELM) lint --strict freeports-frontend --set apiUrl=https://data.example.org
	$(HELM) template check freeports-frontend --set apiUrl=https://data.example.org > /dev/null

check-compose: ## the compose file is valid
	cd deploy/compose && docker compose config --quiet

check-truenas: ## the TrueNAS app passes TrueNAS' own validator and renders every test-values file
	scripts/truenas.sh

check-truenas-run: image ## the compose file TrueNAS renders runs, serves its answers, stops cleanly
	scripts/check-truenas-run.sh

truenas: ## the TrueNAS app rendered with your answers: make truenas VALUES=my-values.yaml
	@test -n "$(VALUES)" || { echo "usage: make truenas VALUES=my-values.yaml (start from deploy/truenas/freeports-frontend/templates/test_values/basic-values.yaml)" >&2; exit 1; }
	scripts/truenas.sh $(VALUES)

ci: pre-commit e2e check ## the local CI: everything a release has to pass

clean: ## remove build products
	rm -rf build dist .react-router test-results playwright-report
