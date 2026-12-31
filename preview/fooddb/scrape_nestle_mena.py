#!/usr/bin/env python3
"""Nestlé MENA product catalogue (nestlegoodnest.com/mena).

Product pages carry a "Nutritional info" block. Only blocks that state
"Per 100 g" are used; per-serving blocks without a printed serving weight are
skipped. Output: data/nestle_mena_raw.json (name, url, values, basis).
"""
import json, os, re, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data")
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/122"}
AR = str.maketrans("٠١٢٣٤٥٦٧٨٩٫", "0123456789.")


def get(u, t=25):
    for _ in range(2):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t).read().decode("utf-8", "replace")
        except Exception:
            pass
    return None


def sitemap_products():
    x = get("https://www.nestlegoodnest.com/mena/sitemap.xml")
    locs = [re.sub(r"<[^>]+>", "", m) for m in re.findall(r"<loc>[^<]*</loc>", x or "")]
    return [u for u in locs if "/products/" in u]


def strip(h):
    h = re.sub(r"<script.*?</script>|<style.*?</style>", " ", h, flags=re.S)
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", h)).translate(AR)


def parse(html):
    t = strip(html)
    i = t.find("Nutritional info")
    if i < 0:
        return None, None
    seg = t[i:i + 700]
    if not re.search(r"(per|/)\s*100\s*g", seg, re.I):
        return None, None
    vals = {}
    pats = [("kcal", r"Energy[^0-9]{0,25}(?:kcal)?[^0-9]{0,10}(\d+(?:[.,]\d+)?)"),
            ("protein", r"Protein[^0-9]{0,15}(\d+(?:[.,]\d+)?)"),
            ("carbs", r"Carbohydrates?[^0-9]{0,20}(\d+(?:[.,]\d+)?)"),
            ("sugar_g", r"sugars?[^0-9]{0,15}(\d+(?:[.,]\d+)?)"),
            ("sat_fat_g", r"[Ss]aturated[^0-9]{0,20}(\d+(?:[.,]\d+)?)"),
            ("fat", r"(?<!saturated )Fat[^0-9]{0,15}(\d+(?:[.,]\d+)?)"),
            ("fiber_g", r"Fib(?:re|er)[^0-9]{0,15}(\d+(?:[.,]\d+)?)"),
            ("sodium_mg", r"Sodium[^0-9]{0,15}(\d+(?:[.,]\d+)?)"),
            ("salt_g", r"Salt[^0-9]{0,15}(\d+(?:[.,]\d+)?)")]
    for f, p in pats:
        m = re.search(p, seg, re.I)
        if m:
            v = float(m.group(1).replace(",", "."))
            if f == "sodium_mg" and v < 5:
                v = round(v * 1000, 1)
            vals[f] = v
    if "kcal" not in vals or len(vals) < 3:
        return None, None
    return vals, "per100"


def title(html):
    m = re.search(r"<h1[^>]*>(.*?)</h1>", html, re.S)
    if m:
        return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", m.group(1))).strip()
    m = re.search(r"<title[^>]*>(.*?)</title>", html, re.S)
    return re.sub(r"\s+", " ", m.group(1)).strip() if m else None


def main():
    urls = sitemap_products()
    print("products in sitemap:", len(urls), flush=True)
    out = []
    def work(u):
        h = get(u)
        if not h:
            return None
        vals, basis = parse(h)
        if not vals:
            return None
        return {"name": title(h), "url": u, "values": vals, "basis": basis}
    with ThreadPoolExecutor(max_workers=6) as ex:
        for r in ex.map(work, urls):
            if r:
                out.append(r)
    json.dump(out, open(os.path.join(DATA, "nestle_mena_raw.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print("with a per-100 g panel:", len(out))
    for r in out:
        print("  ", r["name"], "|", r["values"])


if __name__ == "__main__":
    main()
