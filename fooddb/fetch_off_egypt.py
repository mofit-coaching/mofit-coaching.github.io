#!/usr/bin/env python3
"""Open Food Facts (Egypt) bulk fetch for the MOFIT Egyptian product layer.

Open Food Facts is our barcode + product-name source, and a panel source where a
product actually carries one. We keep the raw nutriment fields, the additive tags
and the product URL so every number stays traceable.

Output: fooddb/data/off_egypt.json
Usage:  python3 fetch_off_egypt.py [--max-pages N]
"""
import json, os, sys, time, urllib.request, urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "data", "off_egypt.json")
UA = "MOFIT-food-db/1.0 (mofit-coaching; nutrition data for a coaching app)"
FIELDS = ",".join([
    "code", "product_name", "product_name_ar", "product_name_en", "generic_name", "brands",
    "categories_tags", "quantity", "serving_size", "serving_quantity", "nutriments",
    "additives_tags", "ingredients_text_ar", "ingredients_text", "labels_tags",
    "states_tags", "last_modified_t", "image_url", "countries_tags",
])


def get(url, tries=6):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=45) as r:
                return json.loads(r.read().decode("utf-8", "replace"))
        except Exception as e:
            print("  retry %d: %s" % (i + 1, e), flush=True)
            time.sleep(8 * (i + 1))
    return None


def main():
    max_pages = 200
    args = sys.argv[1:]
    if "--max-pages" in args:
        max_pages = int(args[args.index("--max-pages") + 1])
    state = {"products": [], "page": 1}
    if os.path.exists(OUT):
        try:
            state = json.load(open(OUT, encoding="utf-8"))
        except Exception:
            pass
    seen = {p["code"] for p in state["products"]}
    page = state["page"]
    while page <= max_pages:
        url = ("https://world.openfoodfacts.org/api/v2/search?countries_tags_en=egypt"
               "&fields=%s&page_size=100&page=%d" % (FIELDS, page))
        j = get(url)
        if not j or "products" not in j:
            print("stop at page %d (no data)" % page, flush=True)
            break
        prods = j["products"]
        if not prods:
            break
        new = 0
        for p in prods:
            c = p.get("code")
            if c and c not in seen:
                seen.add(c)
                state["products"].append(p)
                new += 1
        print("page %d: %d products (%d new), total %d of %s"
              % (page, len(prods), new, len(state["products"]), j.get("count")), flush=True)
        page += 1
        state["page"] = page
        json.dump(state, open(OUT, "w", encoding="utf-8"), ensure_ascii=False)
        if not prods:
            break
        time.sleep(2)
    json.dump(state, open(OUT, "w", encoding="utf-8"), ensure_ascii=False)
    print("done: %d products" % len(state["products"]))


if __name__ == "__main__":
    main()
