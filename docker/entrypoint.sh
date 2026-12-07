#!/bin/sh
# Start of the Comic Commander container (design 016 E12).
#
# The container starts as root for one reason: the mapped /config belongs to whoever created it
# on the host (Docker: root). It is handed to the user the server runs as – PUID:PGID, on Unraid
# 99:100 (nobody:users) – and then root is given up for good (no new privileges).
# Started with `--user`, the server simply runs as that user.
set -eu

PUID="${PUID:-99}"
PGID="${PGID:-100}"
UMASK="${UMASK:-022}"
CONFIG="${CC_CONFIG_DIR:-/config}"
CACHE="${CC_CACHE_DIR:-$CONFIG/cache}"
SERVER=/usr/local/bin/comic-commander-server

case "$PUID$PGID" in
  '' | *[!0-9]*)
    echo "Comic Commander cannot start: PUID and PGID must be numbers (PUID=$PUID, PGID=$PGID)" >&2
    exit 2
    ;;
esac
case "$UMASK" in
  '' | *[!0-7]*)
    echo "Comic Commander cannot start: UMASK must be octal, e.g. 022 (UMASK=$UMASK)" >&2
    exit 2
    ;;
esac
umask "$UMASK"

# what needs no server: --version, --help, --healthcheck
if [ "$#" -gt 0 ]; then
  exec "$SERVER" "$@"
fi

if [ "$(id -u)" = "0" ]; then
  for dir in "$CONFIG" "$CACHE"; do
    mkdir -p "$dir"
    # only when the owner differs: a big cache is not walked on every start
    if [ "$(stat -c '%u:%g' "$dir")" != "$PUID:$PGID" ]; then
      chown -R "$PUID:$PGID" "$dir"
    fi
  done
  # no entry in /etc/passwd is needed; HOME must not be root's
  export HOME="$CONFIG"
  exec setpriv --reuid "$PUID" --regid "$PGID" --clear-groups --no-new-privs "$SERVER"
fi

exec "$SERVER"
