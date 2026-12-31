#!/usr/bin/env python3
"""Every Open Food Facts product carrying an Egyptian GS1 barcode (622…).

Barcodes are global: a 622-prefix GTIN is the same product in Egypt whatever
country tag the contributor used, so this widens the Egypt-tagged set without
inventing anything. Output: data/off_622.json (OFF product shape, same as
off_egypt.json so apply.py can read it).
"""
import json, os, time, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data")
UA = "MOFIT-food-db/1.0 (https://mofit-coaching.github.io)"
FIELDS = ",".join([
    "code", "product_name", "product_name_ar", "brands", "categories", "categories_tags",
    "nutriments", "quantity", "additives_tags", "countries_tags", "states_tags",
])


def page(n, size=1000):
    q = urllib.parse.urlencode({"q": "code:622*", "page": n, "page_size": size, "fields": FIELDS})
    url = "https://search.openfoodfacts.org/search?" + q
    for i in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            return json.loads(urllib.request.urlopen(req, timeout=60).read().decode())
        except Exception as e:
            print("  retry", n, e, flush=True)
            time.sleep(3 * (i + 1))
    return None


def main():
    out, seen, n = [], set(), 1
    while True:
        r = page(n)
        if not r:
            break
        hits = r.get("hits") or []
        if not hits:
            break
        for h in hits:
            c = str(h.get("code") or "").strip()
            if not c or c in seen:
                continue
            seen.add(c)
            out.append(h)
        print("page %d: %d hits, total %d / %s" % (n, len(hits), len(out), r.get("count")), flush=True)
        if len(hits) < 1000:
            break
        n += 1
        time.sleep(1)
    path = os.path.join(DATA, "off_622.json")
    json.dump({"products": out}, open(path, "w", encoding="utf-8"), ensure_ascii=False)
    withp = [p for p in out if ((p.get("nutriments") or {}).get("energy-kcal_100g") is not None
                                or (p.get("nutriments") or {}).get("proteins_100g") is not None)]
    print("saved %d products (%d with a panel) -> %s" % (len(out), len(withp), path))


if __name__ == "__main__":
    main()
