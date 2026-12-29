#!/bin/sh
# Checks a Comic Commander image the way a NAS uses it (design 016): start as root with
# PUID/PGID, a read-only library, a mapped /config – then scan, cover, page, the guard, the
# password, a restart, a quick stop and an import (design 021). Used by the Docker workflow and by hand:
#
#   docker build -t comic-commander:dev . && docker/smoke-test.sh comic-commander:dev
#
# Needs docker, curl and python3. Leaves nothing behind.
set -eu

IMAGE="${1:-comic-commander:dev}"
PORT="${CC_TEST_PORT:-18081}"
NAME="cc-smoke-$$"
PW_NAME="$NAME-pw"
IMPORT_NAME="$NAME-import"
RO_NAME="$NAME-ro"
BASE="http://127.0.0.1:$PORT"
WORK="$(mktemp -d)"
# a 32 × 48 JPEG – the only page of the test book
JPEG='/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCAAwACADASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAAAAUH/8QAFhAAAwAAAAAAAAAAAAAAAAAAABRh/8QAGAEBAAMBAAAAAAAAAAAAAAAAAAIEBgX/xAAXEQEAAwAAAAAAAAAAAAAAAAAAEhRh/9oADAMBAAIRAxEAPwDMFYFYWVYFYdy7qMEZWBWFlWBWC7pBaVgVhZVgVhj7ursEZWBWFlWBWC7pBaVgVhZVgVhjrursEZWBWFlWBWC7pB//2Q=='

cleanup() {
  docker rm -f "$NAME" "$PW_NAME" "$IMPORT_NAME" "$RO_NAME" >/dev/null 2>&1 || true
  rm -rf "$WORK" 2>/dev/null || true
}
trap cleanup EXIT

fail() {
  echo "FAILED: $*" >&2
  echo "--- container log" >&2
  docker logs "$NAME" 2>&1 | tail -30 >&2 || true
  exit 1
}
step() { echo "· $*"; }

# A command of the app, sent as our own pages send it. $1 = command, $2 = JSON arguments.
api() {
  curl -sS --max-time 60 -X POST "$BASE/api/$1" \
    -H 'content-type: application/json' -H 'x-cc-request: 1' -d "$2"
}
status() { curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$@"; }
wait_for_server() {
  i=0
  until [ "$(status "$BASE/api/health")" = "200" ]; do
    i=$((i + 1))
    [ "$i" -lt 60 ] || fail "the server does not answer on $BASE"
    sleep 0.5
  done
}

mkdir -p "$WORK/comics/Hägar 🦸" "$WORK/config"
python3 - "$WORK/comics/Hägar 🦸/Hägar 01.cbz" "$JPEG" <<'PY'
import base64, sys, zipfile
with zipfile.ZipFile(sys.argv[1], "w") as z:
    z.writestr("Seite 01.jpg", base64.b64decode(sys.argv[2]))
    z.writestr("Seite 02.jpg", base64.b64decode(sys.argv[2]))
PY
head -c 2048 /dev/urandom > "$WORK/comics/kaputt.cbz"
# a link that is named like a book and leads out of the library (review 016 #1)
ln -s /etc/passwd "$WORK/comics/leak.cbz"
before="$(cd "$WORK/comics" && find . -type f -exec cksum {} + | sort)"

step "version"
docker run --rm "$IMAGE" --version | grep -q "Comic Commander server" || fail "--version"

step "start as root with PUID=$(id -u) PGID=$(id -g), library read-only"
docker run -d --name "$NAME" -p "127.0.0.1:$PORT:8080" \
  -e PUID="$(id -u)" -e PGID="$(id -g)" \
  -v "$WORK/comics:/comics:ro" -v "$WORK/config:/config" "$IMAGE" >/dev/null
wait_for_server
docker exec "$NAME" /usr/local/bin/comic-commander-server --healthcheck || fail "--healthcheck"
uid="$(docker exec "$NAME" sh -c "grep '^Uid:' /proc/1/status | awk '{print \$2}'")"
[ "$uid" = "$(id -u)" ] || fail "the server runs as uid $uid, not $(id -u)"
docker exec "$NAME" sh -c "grep -q '^NoNewPrivs:.*1' /proc/1/status" || fail "new privileges are possible"

step "the page, its policy and the health check"
[ "$(status "$BASE/")" = "200" ] || fail "no frontend"
curl -sI "$BASE/" | grep -qi "^content-security-policy: default-src 'self'" || fail "no CSP"
curl -sI -H 'accept-encoding: gzip' "$BASE/" | grep -qi '^content-encoding: gzip' || fail "index.html is not sent packed"

step "first start: the library root is offered, a category is saved"
[ "$(api default_comics_dir '{}')" = '"/comics"' ] || fail "default_comics_dir"
cat="$(api save_categories '{"config":{"categories":[{"baseDir":"/comics","bookExtensions":[".cbz"]}]}}' |
  python3 -c 'import json,sys; print(json.load(sys.stdin)["categories"][0]["id"])')" || fail "save_categories"
[ -f "$WORK/config/categories.json" ] || fail "categories.json is not in the mapped folder"
owner="$(python3 -c 'import os,sys; print(os.stat(sys.argv[1]).st_uid)' "$WORK/config/categories.json")"
[ "$owner" = "$(id -u)" ] || fail "categories.json belongs to uid $owner"

step "scan: the events of the request, until the scan lets go"
scan="$(api open_category "{\"id\":\"$cat\"}")"
echo "$scan" | grep -q '^event: end' || fail "the scan stream did not end"
book="$(echo "$scan" | python3 -c '
import json, sys
for line in sys.stdin:
    if line.startswith("data: "):
        event = json.loads(line[6:])
        for b in (event or {}).get("books", []) if isinstance(event, dict) else []:
            if b["name"].startswith("H"):
                print(b["id"])
')"
[ -n "$book" ] || fail "the book with umlaut and emoji was not found"
if echo "$scan" | grep -q 'leak\.cbz'; then fail "a link out of the library was listed as a book"; fi

step "cover and page"
type="$(curl -s -o "$WORK/cover.jpg" -w '%{content_type}' "$BASE/cover/$cat.$book.0")"
[ "$type" = "image/jpeg" ] && [ -s "$WORK/cover.jpg" ] || fail "cover: $type"
token="$(api open_book "{\"categoryId\":\"$cat\",\"bookId\":\"$book\"}" |
  python3 -c '
import json, sys
for line in sys.stdin:
    if line.startswith("data: "):
        print(json.loads(line[6:])["token"]); break
')"
[ "$(status "$BASE/page/$token.1.0")" = "200" ] || fail "page"
[ "$(status "$BASE/download/$cat.$book")" = "200" ] || fail "download"
[ -d "$WORK/config/cache" ] || fail "the cache is not below /config"

step "the guard: foreign host names and foreign pages are refused"
[ "$(status -H 'Host: evil.example.com' "$BASE/")" = "403" ] || fail "a foreign Host got an answer"
[ "$(status -X POST -H 'content-type: application/json' -d '{}' "$BASE/api/load_categories")" = "403" ] ||
  fail "a command without our header got an answer"
[ "$(status -H 'sec-fetch-site: cross-site' "$BASE/cover/$cat.$book.0")" = "403" ] ||
  fail "a foreign page got a cover"
[ "$(api save_categories '{"config":{"categories":[{"baseDir":"/etc","bookExtensions":[".cbz"]}]}}' |
  python3 -c 'import json,sys; print(json.load(sys.stdin)["code"])')" = "outside_library" ] ||
  fail "a category outside /comics was accepted"

step "restart: the categories are still there"
docker restart -t 10 "$NAME" >/dev/null
wait_for_server
api load_categories '{}' | grep -q "$cat" || fail "the category is gone after a restart"

step "nothing was written into the library"
after="$(cd "$WORK/comics" && find . -type f -exec cksum {} + | sort)"
[ "$before" = "$after" ] || fail "the library changed"

step "stop"
start="$(date +%s)"
docker stop -t 20 "$NAME" >/dev/null
took=$(( $(date +%s) - start ))
[ "$took" -le 5 ] || fail "stopping took $took s"
[ "$(docker inspect -f '{{.State.ExitCode}}' "$NAME")" = "0" ] || fail "exit code after stop"

step "with a password"
docker rm -f "$NAME" >/dev/null
docker run -d --name "$PW_NAME" -p "127.0.0.1:$PORT:8080" -e CC_PASSWORD='s3cret pass' \
  -v "$WORK/comics:/comics:ro" "$IMAGE" >/dev/null
wait_for_server
[ "$(status "$BASE/")" = "401" ] || fail "the page without a password"
[ "$(status -u 'anyone:wrong' "$BASE/")" = "401" ] || fail "a wrong password"
[ "$(status -u 'anyone:s3cret pass' "$BASE/")" = "200" ] || fail "the right password"
[ "$(status "$BASE/api/health")" = "200" ] || fail "the health check needs no password"
docker rm -f "$PW_NAME" >/dev/null

step "an import folder in a read-only library: the log names the setting"
for option in CC_IMPORT_DIR CC_DUPLICATES_MOVE_DIR; do
  mkdir -p "$WORK/locked/_Aside"
  docker run -d --name "$RO_NAME" -e CC_PASSWORD='s3cret pass' -e "$option=/comics/_Aside" \
    -v "$WORK/locked:/comics:ro" "$IMAGE" >/dev/null
  i=0
  while [ "$(docker inspect -f '{{.State.Running}}' "$RO_NAME")" = "true" ]; do
    i=$((i + 1))
    [ "$i" -lt 40 ] || fail "$option: the server started with a read-only library"
    sleep 0.25
  done
  docker logs "$RO_NAME" 2>&1 | grep "$option" | grep -q 'Access Mode.*Read/Write' \
    || fail "$option: $(docker logs "$RO_NAME" 2>&1)"
  docker rm -f "$RO_NAME" >/dev/null
done

step "import: new books are filed, a copy goes, empty folders too"
python3 - "$WORK/lib" <<'PY'
import os, random, shutil, struct, sys, zipfile, zlib

def page(seed):  # a PNG of coloured blocks: every seed another picture
    r = random.Random(seed)
    blocks = [[bytes(r.randrange(256) for _ in range(3)) for _ in range(6)] for _ in range(9)]
    rows = b"".join(b"\0" + b"".join(blocks[y // 40][x // 40] for x in range(240)) for y in range(360))
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d))
    head = struct.pack(">IIBBBBB", 240, 360, 8, 2, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", head) + chunk(b"IDAT", zlib.compress(rows)) + chunk(b"IEND", b"")

lib = sys.argv[1]
def book(path, seed):
    os.makedirs(os.path.dirname(f"{lib}/{path}"), exist_ok=True)
    with zipfile.ZipFile(f"{lib}/{path}", "w") as z:
        for i in range(4):
            z.writestr(f"{i:02}.png", page(f"{seed}/{i}"))
for a, series in [("a/as", "Asterix"), ("b/be", "Bessy"), ("h/ha", "Hägar")]:
    book(f"{a}/{series}/{series} 01.cbz", series)
book("_Imports/Asterix 02.cbz", "new volume")
book("_Imports/Die Schlümpfe 01.cbz", "new series")
shutil.copy(f"{lib}/h/ha/Hägar/Hägar 01.cbz", f"{lib}/_Imports/noch einmal.cbz")
for d in ["_Dublicates", "leer/unten"]:
    os.makedirs(f"{lib}/{d}")
PY
docker run -d --name "$IMPORT_NAME" -p "127.0.0.1:$PORT:8080" -e CC_PASSWORD='s3cret pass' \
  -e PUID="$(id -u)" -e PGID="$(id -g)" \
  -e CC_IMPORT_DIR=/comics/_Imports -e CC_DUPLICATES_MOVE_DIR=/comics/_Dublicates \
  -v "$WORK/lib:/comics" "$IMAGE" >/dev/null
wait_for_server
python3 - "$BASE" <<'PY' || { docker logs "$IMPORT_NAME" 2>&1 | tail -20 >&2; fail "import"; }
import base64, json, sys, urllib.request

def api(command, args):
    r = urllib.request.Request(f"{sys.argv[1]}/api/{command}", json.dumps(args).encode(), {
        "content-type": "application/json", "x-cc-request": "1",
        "authorization": "Basic " + base64.b64encode(b"anyone:s3cret pass").decode()})
    return urllib.request.urlopen(r, timeout=60).read().decode()
def last(stream, kind):  # the events of a job, until the one that ends it
    events = [json.loads(l[6:]) for l in stream.splitlines() if l.startswith("data: ")]
    found = [e for e in events if isinstance(e, dict) and e.get("kind") == kind]
    assert found, events[-3:]
    return found[-1]

config = {"config": {"categories": [{"baseDir": "/comics", "bookExtensions": [".cbz"]}]}}
cat = json.loads(api("save_categories", config))["categories"][0]["id"]
def plan(source):
    return last(api("start_filing_plan", {"categoryId": cat, "source": source}), "planned")["plan"]
def apply(plan, file, groups):
    return last(api("start_filing", {"planId": plan["id"], "file": file, "groups": groups, "discard": "delete"}), "done")

p = plan("imports")
copies = {m["bookId"]: m["relation"] for g in p["groups"] for m in g["members"]}
file = [{"bookId": i["book"]["id"], "branch": 0} for i in p["items"] if i["book"]["id"] not in copies]
old = p["partners"][0]["book"]["id"]
groups = [{"keep": old, "remove": [{"bookId": b, "relation": r} for b, r in copies.items() if b != old]}]
assert len(p["items"]) == 3 and len(file) == 2 and len(groups[0]["remove"]) == 1, p
apply(p, file, groups)
empty = plan("empty")
assert empty["folders"] == ["leer"], empty["folders"]
apply(empty, [], [])
PY
found="$(cd "$WORK/lib" && find . -mindepth 1 \( -type f -o -empty \) ! -name '.cc-*' | LC_ALL=C sort)"
expected="./a/as/Asterix/Asterix 01.cbz
./a/as/Asterix/Asterix 02.cbz
./b/be/Bessy/Bessy 01.cbz
./h/ha/Hägar/Hägar 01.cbz
./s/sc/Die Schlümpfe/Die Schlümpfe 01.cbz"
[ "$found" = "$expected" ] || fail "after the import: $found"
[ -f "$WORK/lib/_Imports/.cc-imports" ] || fail "the import folder is not marked"

step "series folders in another order, and back"
python3 - "$BASE" "$WORK/lib" <<'PY' || { docker logs "$IMPORT_NAME" 2>&1 | tail -20 >&2; fail "regroup"; }
import base64, json, os, sys, urllib.request

def api(command, args):
    r = urllib.request.Request(f"{sys.argv[1]}/api/{command}", json.dumps(args).encode(), {
        "content-type": "application/json", "x-cc-request": "1",
        "authorization": "Basic " + base64.b64encode(b"anyone:s3cret pass").decode()})
    return urllib.request.urlopen(r, timeout=60).read().decode()
def last(stream, kind):
    events = [json.loads(l[6:]) for l in stream.splitlines() if l.startswith("data: ")]
    found = [e for e in events if isinstance(e, dict) and e.get("kind") == kind]
    assert found, events[-3:]
    return found[-1]
def tree():
    return sorted(os.path.relpath(os.path.join(d, f), sys.argv[2])
                  for d, _, files in os.walk(sys.argv[2]) for f in files if not f.startswith(".cc-"))

cat = json.loads(api("load_categories", {}))["config"]["categories"][0]["id"]
def plan(**more):
    return last(api("start_filing_plan", {"categoryId": cat, "source": "regroup", **more}), "planned")["plan"]
def apply(p):
    folders = [f["id"] for f in p["regroup"]["folders"] if not f["taken"]]
    done = last(api("start_filing", {"planId": p["id"], "file": [], "groups": [], "discard": "delete", "folders": folders}), "done")
    assert len(done["filed"]) == 4 and not done["skipped"], done
    return done

before = tree()
first = plan()
assert first["branches"][0]["shape"] == "letters2" and first["regroup"]["last"] is None, first
apply(plan(layout="series"))
assert "Die Schlümpfe/Die Schlümpfe 01.cbz" in tree() and not os.path.exists(f"{sys.argv[2]}/a"), tree()
assert plan()["regroup"]["last"]["folders"] == 4
apply(plan(undo=True))
assert tree() == before, tree()
assert plan()["regroup"]["last"] is None
PY
docker rm -f "$IMPORT_NAME" >/dev/null

echo "ok: $IMAGE"
