# The Portlight image: the static site built with node, served by unprivileged nginx (user 101,
# port 8080, read-only root filesystem). The entrypoint writes config.json from
# FREEPORTS_API_URL / FREEPORTS_API_NODES (docs/distribution.md). No BuildKit-only syntax.

FROM node:22-alpine AS build
WORKDIR /src
# Dependencies first, in their own layer.
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# A prefix to serve the site under, e.g. /portlight/ (with both slashes).
ARG BASE_PATH=/
RUN BASE_PATH="$BASE_PATH" npm run build

FROM nginxinc/nginx-unprivileged:1.28-alpine
ARG BASE_PATH=/
COPY --from=build /src/build/client /usr/share/nginx/html${BASE_PATH}
COPY deploy/image/nginx.conf /etc/nginx/conf.d/default.conf
COPY deploy/image/entrypoint.sh /portlight-entrypoint.sh
USER root
RUN sed -i "s|@BASE_PATH@|${BASE_PATH}|g" /etc/nginx/conf.d/default.conf /portlight-entrypoint.sh
USER 101
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
    CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
STOPSIGNAL SIGQUIT
ENTRYPOINT ["/portlight-entrypoint.sh"]
