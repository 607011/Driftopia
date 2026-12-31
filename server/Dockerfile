FROM rust:1-alpine AS build
RUN apk add --no-cache musl-dev
WORKDIR /app
COPY . .
RUN --mount=type=cache,target=/usr/local/cargo/registry --mount=type=cache,target=/app/target \
	cargo build --release --locked && cp target/release/driftopia-server /driftopia-server

FROM alpine:3
COPY --from=build /driftopia-server /usr/local/bin/
ENV BIND=0.0.0.0 PORT=8787
USER nobody
STOPSIGNAL SIGINT
HEALTHCHECK --interval=30s --start-period=15s --start-interval=1s CMD wget -qO- http://127.0.0.1:8787/health || exit 1
CMD ["driftopia-server"]
