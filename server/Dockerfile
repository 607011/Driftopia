# Compiled on the computer at hand for whatever the image is for, nothing is emulated
FROM --platform=$BUILDPLATFORM rust:1-alpine AS build
ARG TARGETARCH
WORKDIR /app
COPY . .
RUN --mount=type=cache,target=/usr/local/cargo/registry --mount=type=cache,target=/app/target \
	case "$TARGETARCH" in amd64) T=x86_64 ;; arm64) T=aarch64 ;; *) echo "not for $TARGETARCH"; exit 1 ;; esac && \
	T=$T-unknown-linux-musl && rustup target add $T && \
	RUSTFLAGS="-Clinker=rust-lld" cargo build --release --locked --target $T && cp target/$T/release/driftopia-server /driftopia-server

FROM alpine:3
LABEL app=driftopia
COPY --from=build /driftopia-server /usr/local/bin/
ENV BIND=0.0.0.0 PORT=8787
USER nobody
STOPSIGNAL SIGINT
HEALTHCHECK --interval=30s --start-period=15s --start-interval=1s CMD wget -qO- http://127.0.0.1:8787/health || exit 1
CMD ["driftopia-server"]
