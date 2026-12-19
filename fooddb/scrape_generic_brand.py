#!/usr/bin/env python3
"""Generic crawler for Egyptian brand sites that publish a nutrition table.

Give it a domain; it reads robots/sitemap for product pages, opens each, and
keeps a panel only when the page states its basis:
  * "per 100 g" / "لكل ١٠٠ جم"  -> used as is
  * per serving                -> converted only when the serving weight in grams
                                  is stated on the same page, otherwise skipped

Output: data/brand_<slug>.json   (same candidate shape as the other scrapers)
Usage:  python3 scrape_generic_brand.py arabdairy.com halwani.com ...
"""
import json, os, re, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data")
UA = "Mozilla/5.0 (compatible; MOFIT-food-db/1.0)"

LABELS = [
    ("kcal", [r"energy", r"calorie", r"\bkcal\b", r"طاقة", r"سعرات", r"سعر حراري"]),
    ("protein", [r"protein", r"بروتين"]),
    ("fat", [r"total fat", r"\bfat\b", r"دهون"]),
    ("sat_fat_g", [r"saturat", r"مشبعة"]),
    ("carbs", [r"carbohydrate", r"carb\.", r"كربوهيدرات"]),
    ("sugar_g", [r"sugar", r"سكريات", r"سكر"]),
    ("fiber_g", [r"fib(?:re|er)", r"ألياف", r"الياف"]),
    ("sodium_mg", [r"sodium", r"صوديوم"]),
    ("salt_g", [r"\bsalt\b", r"ملح"]),
]

AR = str.maketrans("٠١٢٣٤٥٦٧٨٩٫", "0123456789.")


def get(url, tries=2, timeout=25):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            return urllib.request.urlopen(req, timeout=timeout).read().decode("utf-8", "replace")
        except Exception:
            time.sleep(1)
    return None


def strip(s):
    s = re.sub(r"<[^>]+>", " ", s)
    s = s.replace("&nbsp;", " ").replace("&amp;", "&").replace("&#8217;", "'")
    return re.sub(r"\s+", " ", s).strip().translate(AR)


def sitemap_urls(domain):
    urls = []
    for path in ("/sitemap.xml", "/sitemap_index.xml", "/wp-sitemap.xml", "/product-sitemap.xml"):
        x = get("https://%s%s" % (domain, path))
        if not x or "<" not in x:
            continue
        locs = re.findall(r"<loc>(.*?)</loc>", x)
        subs = [l for l in locs if l.endswith(".xml")]
        for s in subs[:6]:
            y = get(s)
            if y:
                urls += re.findall(r"<loc>(.*?)</loc>", y)
        urls += [l for l in locs if not l.endswith(".xml")]
        if urls:
            break
    return sorted(set(urls))


def looks_like_product(u):
    p = urllib.parse.urlparse(u).path.lower()
    if any(k in p for k in ("/product", "/brand", "/our-", "/shop", "/item", "/catalogue", "/p/")):
        return True
    return False


def parse_page(html):
    name = None
    m = re.search(r"<h1[^>]*>(.*?)</h1>", html, flags=re.S)
    if m:
        name = strip(m.group(1))
    body = strip(re.sub(r"<script.*?</script>|<style.*?</style>", " ", html, flags=re.S))
    basis100 = bool(re.search(r"per\s*100\s*(?:g|ml|gram|مل|جم)", body, flags=re.I))
    # serving weight, when the page states one
    serving = None
    m = re.search(r"serv(?:ing)?\s*size[^0-9]{0,20}(\d+(?:[.,]\d+)?)\s*(g|ml|جم|مل)", body, flags=re.I)
    if m:
        serving = float(m.group(1).replace(",", "."))
    tables = re.findall(r"<table.*?</table>", html, flags=re.S)
    for t in tables:
        rows = re.findall(r"<tr[^>]*>(.*?)</tr>", t, flags=re.S)
        vals = {}
        for r in rows:
            cells = [strip(c) for c in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", r, flags=re.S)]
            if len(cells) < 2:
                continue
            label = cells[0].lower()
            for field, pats in LABELS:
                if any(re.search(p, label, flags=re.I) for p in pats):
                    m2 = re.search(r"\d+(?:[.,]\d+)?", cells[1])
                    if m2 and field not in vals:
                        vals[field] = float(m2.group(0).replace(",", "."))
                    break
        if len(vals) < 3:
            continue
        if basis100:
            return name, vals, "per100"
        if serving:
            per = {k: round(v * 100.0 / serving, 2) for k, v in vals.items()}
            return name, per, "serving→100g (%s g)" % serving
    return name, None, None


def crawl(domain, brand, category, limit=250):
    urls = [u for u in sitemap_urls(domain) if looks_like_product(u)]
    if not urls:
        urls = [u for u in sitemap_urls(domain)][:limit]
    urls = urls[:limit]
    print("%s: %d candidate pages" % (domain, len(urls)), flush=True)
    out = []
    def work(u):
        h = get(u)
        if not h:
            return None
        n, vals, basis = parse_page(h)
        if not vals or not n or len(n) < 3:
            return None
        return {"source": brand, "source_url": u, "panel_source": "%s – موقع الشركة (%s)" % (brand, basis),
                "barcode": None, "name": n, "brand": brand, "category": category,
                "unit": "جم", "package_g": None, "additives": [], "values": vals}
    with ThreadPoolExecutor(max_workers=4) as ex:
        for r in ex.map(work, urls):
            if r:
                out.append(r)
    path = os.path.join(DATA, "brand_%s.json" % re.sub(r"\W+", "_", domain))
    json.dump(out, open(path, "w", encoding="utf-8"), ensure_ascii=False)
    print("%s: %d products with a panel" % (domain, len(out)), flush=True)
    return out


if __name__ == "__main__":
    jobs = {
        "arabdairy.com": ("Domty / Arab Dairy", "ألبان وأجبان"),
        "halwani.com": ("Halwani Bros", "لحوم ودواجن"),
        "beyti.com": ("Beyti", "بيض وألبان"),
        "faragalla.com": ("Faragalla", "لحوم ودواجن"),
        "almarai.com": ("Almarai", "بيض وألبان"),
        "juhayna.com": ("Juhayna", "بيض وألبان"),
        "biscomisr.com": ("Bisco Misr", "حلويات"),
        "elrashidielmizan.com": ("الرشيدي الميزان", "منتجات سوبر ماركت متنوعة"),
        "vitrac.com": ("Vitrac", "حلويات"),
    }
    only = sys.argv[1:]
    for d, (brand, cat) in jobs.items():
        if only and d not in only:
            continue
        crawl(d, brand, cat)
