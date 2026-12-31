# The finished game, served by Caddy. Built from the root of the repository, .dockerignore says what gets in
FROM --platform=$BUILDPLATFORM node:24-alpine AS game
WORKDIR /game
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG SERVER_URL
RUN SERVER_URL="$SERVER_URL" npm run build

FROM caddy:2-alpine
LABEL app=driftopia
COPY docker/Caddyfile /etc/caddy/Caddyfile
COPY --from=game /game/dist /srv
