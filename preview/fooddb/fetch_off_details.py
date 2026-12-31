#!/usr/bin/env python3
"""Egypt product list + per-product details from Open Food Facts.

The legacy search API rate-limits hard, but the newer search service
(search.openfoodfacts.org) returns the whole Egyptian product set quickly and
the per-product API is generous. We use them together:

  1. list  — every Egyptian product: code, brand, name, quantity
  2. detail — for the products that actually carry nutrition, the full panel
              and the additive tags

Output: data/off_list.json, data/off_details.json (resumable)
Usage:  python3 fetch_off_details.py --list
        python3 fetch_off_details.py --details [--limit N]
"""
import json, os, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data")
UA = "MOFIT-food-db/1.0 (mofit-coaching)"
LIST_Q = 'countries:"en:egypt"'
NUTRI_Q = 'countries:"en:egypt" AND no_nutrition_data:false'


def get_json(url, tries=4, timeout=45):
    for i in range(tries):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=timeout)
            return json.loads(r.read().decode("utf-8", "replace"))
        except Exception as e:
            if i == tries - 1:
                return None
            time.sleep(2 * (i + 1))
    return None


def fetch_list():
    out = os.path.join(DATA, "off_list.json")
    rows = []
    page = 1
    while True:
        u = ("https://search.openfoodfacts.org/search?q=%s&page_size=1000&page=%d"
             % (urllib.parse.quote(LIST_Q), page))
        j = get_json(u)
        if not j or not j.get("hits"):
            break
        for h in j["hits"]:
            rows.append({k: h.get(k) for k in ("code", "product_name_en", "brands", "quantity",
                                               "categories_tags", "no_nutrition_data",
                                               "image_nutrition_url", "lang")})
        print("page %d: %d hits (total %d of %s)" % (page, len(j["hits"]), len(rows), j.get("count")), flush=True)
        if len(rows) >= (j.get("count") or 0):
            break
        page += 1
        time.sleep(1)
    json.dump(rows, open(out, "w", encoding="utf-8"), ensure_ascii=False)
    print("saved %d products" % len(rows))


def codes_with_nutrition():
    codes = []
    page = 1
    while True:
        u = ("https://search.openfoodfacts.org/search?q=%s&page_size=1000&page=%d"
             % (urllib.parse.quote(NUTRI_Q), page))
        j = get_json(u)
        if not j or not j.get("hits"):
            break
        codes += [h["code"] for h in j["hits"]]
        if len(codes) >= (j.get("count") or 0):
            break
        page += 1
        time.sleep(1)
    return codes


FIELDS = ("code,product_name,product_name_ar,product_name_en,brands,categories_tags,quantity,"
          "serving_size,serving_quantity,nutriments,additives_tags,image_nutrition_url")


def one(code):
    u = "https://world.openfoodfacts.org/api/v2/product/%s.json?fields=%s" % (code, FIELDS)
    j = get_json(u, tries=3, timeout=30)
    if not j or j.get("status") != 1:
        return code, None
    return code, j.get("product")


def fetch_details(limit=None):
    out = os.path.join(DATA, "off_details.json")
    have = json.load(open(out, encoding="utf-8")) if os.path.exists(out) else {}
    codes = codes_with_nutrition()
    todo = [c for c in codes if c not in have]
    if limit:
        todo = todo[:limit]
    print("with nutrition: %d, cached: %d, todo: %d" % (len(codes), len(have), len(todo)), flush=True)
    with ThreadPoolExecutor(max_workers=3) as ex:
        for i, (code, prod) in enumerate(ex.map(one, todo), 1):
            have[code] = prod
            if i % 50 == 0:
                print("  %d/%d" % (i, len(todo)), flush=True)
                json.dump(have, open(out, "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(have, open(out, "w", encoding="utf-8"), ensure_ascii=False)
    ok = sum(1 for v in have.values() if v)
    print("saved %d details (%d with a product)" % (len(have), ok))


if __name__ == "__main__":
    if "--list" in sys.argv:
        fetch_list()
    else:
        lim = None
        if "--limit" in sys.argv:
            lim = int(sys.argv[sys.argv.index("--limit") + 1])
        fetch_details(lim)
