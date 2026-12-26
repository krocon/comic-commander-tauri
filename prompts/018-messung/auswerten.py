#!/usr/bin/env python3
"""Auswertung zu Prompt 018: was findet die Suche heute, was fände ein Abgleich aller Seiten?

    python3 auswerten.py <ausgabe.jsonl> [<regex mit einer Gruppe>]

Der reguläre Ausdruck sagt, welche Bücher **dasselbe Buch** sind: gleiche erste Gruppe = gleich
(z. B. 'Kaiserin[ _](\\d+)'). Ohne ihn werden nur die Paare mit der höchsten Deckung gezeigt.
Nur Standardbibliothek.
"""
import collections
import itertools
import json
import os
import re
import sys

MIN_CONTRAST = 3.0  # wie fingerprint::MIN_CONTRAST: flache Seiten zählen nicht


def ham(a, b):
    return bin(a ^ b).count("1")


def today(a, b):
    """fingerprint::distance – die ersten vier Seiten, wie die App heute vergleicht."""
    if not isinstance(a, dict) or not isinstance(b, dict) or "hashes" not in a or "hashes" not in b:
        return None
    ra, rb = a["w"] / a["h"], b["w"] / b["h"]
    if abs(a["pages"] - b["pages"]) > 1 or abs(ra - rb) / max(ra, rb) > 0.10:
        return None
    worst = 0
    for i in range(min(len(a["hashes"]), len(b["hashes"]))):
        fa, fb = a["flat"] >> i & 1, b["flat"] >> i & 1
        if fa and fb:
            continue
        if fa != fb:
            return None
        worst = max(worst, ham(int(a["hashes"][i], 16), int(b["hashes"][i], 16)))
    return worst


def lcs(a, b, threshold):
    """Längste gemeinsame Teilfolge: zwei Seiten sind gleich, wenn höchstens `threshold` Bit abweichen."""
    prev = [0] * (len(b) + 1)
    for x in a:
        cur = [0] * (len(b) + 1)
        for j, y in enumerate(b, 1):
            cur[j] = prev[j - 1] + 1 if ham(x, y) <= threshold else max(prev[j], cur[j - 1])
        prev = cur
    return prev[-1]


def main():
    books = [json.loads(line) for line in open(sys.argv[1], encoding="utf-8")]
    same = re.compile(sys.argv[2]) if len(sys.argv) > 2 else None
    for b in books:
        b["name"] = os.path.basename(b["path"])
        b["seq"] = [int(p["phash"], 16) for p in b["pages"] if "phash" in p and p["contrast"] >= MIN_CONTRAST]
    broken = [b["name"] for b in books if b["error"] or not b["pages"]]
    print(f"{len(books)} Bücher, nicht lesbar: {broken}")

    # Stufe 1 der App vergleicht Bytes; hier genügt die Größe als Näherung
    by_size = collections.defaultdict(list)
    for b in sorted(books, key=lambda b: b["name"]):
        by_size[b["size"]].append(b)
    unique = [group[0] for group in by_size.values()]
    print(f"gleiche Größe (≈ identisch): {sum(len(g) > 1 for g in by_size.values())} Gruppen, {len(unique)} verschiedene Inhalte")

    def is_same(a, b):
        if not same:
            return False
        ma, mb = same.search(a["name"]), same.search(b["name"])
        return bool(ma and mb and ma.group(1) == mb.group(1))

    pairs = list(itertools.combinations(unique, 2))
    hits = [(d, a["name"], b["name"]) for a, b in pairs if (d := today(a["fp"], b["fp"])) is not None and d <= 16]
    print(f"\nheute (erste 4 Seiten, Abstand ≤ 16): {len(hits)} Paare")
    for d, a, b in sorted(hits):
        print(f"  {d:2}  {a}  |  {b}")

    keys = collections.defaultdict(list)
    for b in unique:
        keys[b["nameKey"]].append(b["name"])
    named = {k: v for k, v in keys.items() if k and len(v) > 1}
    print(f"heute (Namensschlüssel): {len(named)} Gruppen")

    print("\nTitelseite allein – die kleinsten Abstände:")
    covers = sorted(
        (ham(int(a["pages"][0]["phash"], 16), int(b["pages"][0]["phash"], 16)), is_same(a, b), a["name"], b["name"])
        for a, b in pairs
        if a["pages"] and b["pages"] and "phash" in a["pages"][0] and "phash" in b["pages"][0]
    )
    for d, s, a, b in covers[:12]:
        print(f"  {d:2}  {'gleich   ' if s else 'verschied'}  {a[:44]}  |  {b[:44]}")

    for threshold in (8, 10, 12):
        rows = []
        for a, b in pairs:
            if not a["seq"] or not b["seq"]:
                continue
            k = lcs(a["seq"], b["seq"], threshold)
            rows.append((k / min(len(a["seq"]), len(b["seq"])), k / max(len(a["seq"]), len(b["seq"])), is_same(a, b), a["name"], b["name"]))
        rows.sort(reverse=True)
        print(f"\nAlle Seiten, Schwelle {threshold} Bit – Deckung (der kürzeren / der längeren Folge):")
        for short, long, s, a, b in [r for r in rows if r[2]] + [r for r in rows if not r[2]][:6]:
            print(f"  {short:4.2f} {long:4.2f}  {'gleich   ' if s else 'verschied'}  {a[:44]}  |  {b[:44]}")

    n = max(1, len(books))
    print(f"\nZeit je Buch: 4 Seiten {sum(b['fpMs'] for b in books) // n} ms, alle Seiten {sum(b['allMs'] for b in books) // n} ms (Summe über {n} Bücher, parallel gelesen)")


if __name__ == "__main__":
    main()
