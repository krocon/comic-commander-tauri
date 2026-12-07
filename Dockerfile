# syntax=docker/dockerfile:1
#
# Comic Commander as a server for a NAS (design 016 E12): the Angular frontend and the windowless
# Rust server in one image – no Tauri, no WebKit, one process.
#
#   docker build -t comic-commander .
#   docker run -p 8080:8080 -v /path/to/comics:/comics:ro -v /path/to/appdata:/config comic-commander
#
# Settings: docs/server.md. Unraid: docs/unraid.md.

# --- 1. the frontend: the same build as in the desktop app ----------------------------------
FROM node:24-trixie-slim AS web
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
WORKDIR /src
# pnpm in the version of package.json ("packageManager")
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile
COPY angular.json tsconfig.json tsconfig.app.json ./
COPY public ./public
COPY src ./src
# browsers that take gzip get the `.gz` next to a file – the server compresses nothing at run time
RUN pnpm build \
 && find dist/comic-commander-tauri/browser -type f -size +1k \
      \( -name '*.js' -o -name '*.css' -o -name '*.html' -o -name '*.svg' -o -name '*.json' \) \
      -exec gzip -9 -k {} +

# --- 2. the server: cc_lib without its `desktop` feature --------------------------------------
FROM rust:1-slim-trixie AS server
ARG TARGETARCH
# the UnRAR sources are C++ (unrar-ng-sys)
RUN apt-get update \
 && apt-get install -y --no-install-recommends g++ \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /src/src-tauri
COPY src-tauri/Cargo.toml src-tauri/Cargo.lock src-tauri/build.rs ./
COPY src-tauri/src ./src
COPY src-tauri/server ./server
ENV CARGO_PROFILE_RELEASE_STRIP=symbols
RUN --mount=type=cache,id=cc-registry,target=/usr/local/cargo/registry,sharing=locked \
    --mount=type=cache,id=cc-target-${TARGETARCH},target=/src/src-tauri/target,sharing=locked \
    cargo build --release --locked -p comic-commander-server \
 && cp target/release/comic-commander-server /comic-commander-server

# --- 3. the image ---------------------------------------------------------------------------
FROM debian:trixie-slim
ARG VERSION=dev
LABEL org.opencontainers.image.title="Comic Commander" \
      org.opencontainers.image.description="Comic browser for CBZ, CBR, CB7, CBT and PDF: covers as a grid, a reader built in – the server for a NAS" \
      org.opencontainers.image.source="https://github.com/krocon/comic-commander-tauri" \
      org.opencontainers.image.url="https://github.com/krocon/comic-commander-tauri" \
      org.opencontainers.image.licenses="MIT" \
      org.opencontainers.image.version="${VERSION}"
COPY --from=server /comic-commander-server /usr/local/bin/comic-commander-server
COPY --from=web /src/dist/comic-commander-tauri/browser /app/web
COPY --chmod=755 docker/entrypoint.sh /usr/local/bin/entrypoint.sh
# the licences of everything inside (among them the unRAR licence)
COPY LICENSE THIRD-PARTY-NOTICES.txt /app/
# /config: categories, reading positions and the cache – map it, or it is gone with the container.
# /comics: the library; read-only is enough, nothing is ever written there.
RUN mkdir -p /config /comics
ENV CC_CONFIG_DIR=/config \
    CC_LIBRARY_ROOTS=/comics \
    CC_BIND=0.0.0.0 \
    CC_PORT=8080 \
    CC_WEB_DIR=/app/web \
    PUID=99 \
    PGID=100 \
    UMASK=022
EXPOSE 8080
# checked every 2 s until the server is up, then every 30 s
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --start-interval=2s --retries=3 \
  CMD ["/usr/local/bin/comic-commander-server", "--healthcheck"]
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
