#!/usr/bin/env python3
"""Multi-domain nutrition-panel scraper for the MOFIT packaged-product layer.

For a domain it reads the sitemap, opens product pages, and keeps a product only
when the page carries a real nutrition panel whose basis is known:
  * a table with a "per 100 g / 100 ml / لكل 100" column  -> that column
  * a table with only a serving column + the serving weight printed -> converted
  * anything else -> skipped (no guessing)

Output: data/site_<slug>.json in the same candidate shape as the other scrapers.
Usage:  python3 scrape_multi.py <domain> <Brand> <category> [limit]
"""
import json, os, re, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from panel_text import extract as text_extract

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data")
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122 Safari/537.36",
      "Accept-Language": "ar,en;q=0.9"}
AR = str.maketrans("٠١٢٣٤٥٦٧٨٩٫", "0123456789.")

LABELS = [
    ("kcal", [r"^energy", r"calorie", r"^kcal", r"طاقة", r"سعرات", r"سعر حراري"]),
    ("protein", [r"protein", r"بروتين"]),
    ("fat", [r"total fat", r"^fat\b", r"دهون"]),
    ("sat_fat_g", [r"saturat", r"مشبعة"]),
    ("carbs", [r"carbohydrate", r"carb\.", r"كربوهيدرات"]),
    ("sugar_g", [r"sugar", r"سكريات", r"سكر"]),
    ("fiber_g", [r"fib(?:re|er)", r"ألياف", r"الياف"]),
    ("sodium_mg", [r"sodium", r"صوديوم"]),
    ("salt_g", [r"\bsalt\b", r"ملح"]),
]
SKIP_LABEL = re.compile(r"trans|cholesterol|added sugar|vitamin|calcium|iron|zinc|magnesium|potassium|omega", re.I)


def get(u, t=15, tries=2):
    for _ in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t).read().decode("utf-8", "replace")
        except Exception:
            pass
    return None


def strip(s):
    s = re.sub(r"<[^>]+>", " ", s)
    s = (s.replace("&nbsp;", " ").replace("&amp;", "&").replace("&#8217;", "'")
          .replace("&quot;", '"').replace("&#039;", "'"))
    return re.sub(r"\s+", " ", s).strip().translate(AR)


def sitemap_urls(domain):
    urls = []
    for p in ("/sitemap.xml", "/sitemap_index.xml", "/wp-sitemap.xml", "/product-sitemap.xml", "/sitemap-index.xml"):
        x = get("https://" + domain + p, t=20)
        if not x or "<loc" not in x:
            continue
        locs = re.findall(r"<loc>\s*(.*?)\s*</loc>", x)
        for s in [l for l in locs if l.endswith(".xml")][:12]:
            y = get(s, t=20)
            if y:
                urls += re.findall(r"<loc>\s*(.*?)\s*</loc>", y)
        urls += [l for l in locs if not l.endswith(".xml")]
        if urls:
            break
    return sorted(set(urls))


def looks_product(u):
    p = urllib.parse.urlparse(u).path.lower()
    return bool(re.search(r"/(product|products|brand|brands|our-|shop|item|p|en/product|pdp)/", p))


def num(s):
    m = re.search(r"\d+(?:[.,]\d+)?", s or "")
    if not m:
        return None
    try:
        return float(m.group(0).replace(",", "."))
    except ValueError:
        return None


def unit_of(s):
    s = (s or "").lower()
    if re.search(r"\bkj\b", s):
        return "kj"
    if re.search(r"\bmg\b|ملجم|مجم", s):
        return "mg"
    if re.search(r"\bµg\b|\bug\b", s):
        return "ug"
    if re.search(r"\bg\b|\bجم\b", s):
        return "g"
    return ""


def is_per100(s):
    s = (s or "").lower()
    return bool(re.search(r"(per|/)\s*100\s*(g|ml|gram|مل|جم)", s) or re.search(r"100\s*(g|ml|جم|مل)\s*(per|/)", s)
                or re.search(r"لكل\s*100|في\s*100", s))


def is_serving(s):
    s = (s or "").lower()
    return bool(re.search(r"serving|حصة|حصه|per\s*pack|لكل\s*عبوة|per\s*piece|لكل\s*قطعة", s))


def serving_weight(text):
    for pat in (r"serv(?:ing)?\s*size[^0-9]{0,25}(\d+(?:[.,]\d+)?)\s*(g|ml|جم|مل)",
                r"(?:حجم|وزن)\s*الحصة[^0-9]{0,25}(\d+(?:[.,]\d+)?)\s*(g|ml|جم|مل)",
                r"(\d+(?:[.,]\d+)?)\s*(g|ml|جم|مل)\s*(?:per\s*serving|لكل\s*حصة)"):
        m = re.search(pat, text, re.I)
        if m:
            return float(m.group(1).replace(",", "."))
    return None


def row_values(cells):
    """{field: (value, unit)} from a label row."""
    label = cells[0].lower()
    if SKIP_LABEL.search(label):
        return None
    for field, pats in LABELS:
        if any(re.search(p, label) for p in pats):
            # value cell: prefer one carrying a unit; for energy prefer kcal
            cands = [c for c in cells[1:] if re.search(r"\d", c)]
            if not cands:
                return None
            if field == "kcal":
                for c in cands:
                    if re.search(r"kcal|كالوري|سعرة|سعرات", c, re.I):
                        v = num(c)
                        return (field, v, "kcal") if v is not None else None
                c = cands[0]
                v = num(c)
                if v is None:
                    return None
                if unit_of(c) == "kj":
                    return (field, round(v / 4.184, 1), "kcal(kJ/4.184)")
                return (field, v, "kcal")
            c = cands[0]
            v = num(c)
            if v is None:
                return None
            u = unit_of(c)
            if field == "sodium_mg":
                if u == "g":
                    v = round(v * 1000, 1)
                elif u == "":
                    if v < 25:      # 0.5 -> g, 500 -> mg
                        v = round(v * 1000, 1)
            if field == "salt_g" and u == "mg":
                v = round(v / 1000, 3)
            if field == "salt_g" and u == "" and v > 40:
                v = round(v / 1000, 3)
            return (field, v, u)
    return None


def parse_table(tbl, page_text):
    rows = re.findall(r"<tr[^>]*>(.*?)</tr>", tbl, flags=re.S | re.I)
    if len(rows) < 3:
        return None
    grid = []
    for r in rows:
        cells = [strip(c) for c in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", r, flags=re.S | re.I)]
        if cells:
            grid.append(cells)
    if not grid:
        return None
    # header row: the first row whose cells mention 100 or serving
    head_idx, col100, colserv = None, None, None
    for i, cells in enumerate(grid[:3]):
        for j, c in enumerate(cells):
            if is_per100(c):
                head_idx, col100 = i, j
            elif is_serving(c) and colserv is None:
                head_idx, colserv = i, j
        if head_idx is not None:
            break
    basis = None
    if head_idx is not None and col100 is not None:
        basis = "per100"
        use = col100
    elif head_idx is not None and colserv is not None:
        basis = "serving"
        use = colserv
    else:
        # no header: single numeric column, trust a page-level per-100 statement
        if not re.search(r"per\s*100|لكل\s*100|100\s*(?:g|ml|جم|مل)", page_text, re.I):
            return None
        basis = "per100"
        use = 1
    vals = {}
    for cells in grid:
        if len(cells) <= use or len(cells) < 2:
            continue
        if is_per100(cells[0]) or is_serving(cells[0]):
            continue
        rv = row_values([cells[0]] + [cells[use]])
        if rv:
            f, v, u = rv
            if v is not None and f not in vals:
                vals[f] = v
    if len(vals) < 2:
        return None
    if basis == "serving":
        sw = serving_weight(page_text)
        if not sw:
            return None
        vals = {k: round(v * 100.0 / sw, 2) for k, v in vals.items()}
        return vals, "serving→100g (%s g)" % sw
    return vals, "per100"


def energy_ok(v):
    """A panel whose stated energy disagrees with its macros is a mis-read column."""
    k = v.get("kcal")
    p, c, f = v.get("protein") or 0, v.get("carbs") or 0, v.get("fat") or 0
    if k is None:
        return False
    if k <= 0 and (p + c + f) > 2:
        return False
    calc = 4 * p + 4 * c + 9 * f
    if calc > 20 and abs(k - calc) > max(60, 0.35 * max(k, calc)):
        return False
    return True


def parse_page(html):
    name = None
    m = re.search(r"<h1[^>]*>(.*?)</h1>", html, flags=re.S | re.I)
    if m:
        name = strip(m.group(1))
    page_text = strip(re.sub(r"<script.*?</script>|<style.*?</style>", " ", html, flags=re.S | re.I))
    best = None
    for t in re.findall(r"<table.*?</table>", html, flags=re.S | re.I):
        if not re.search(r"(?i)energy|calorie|protein|طاقة|بروتين|دهون", strip(t)):
            continue
        r = parse_table(t, page_text)
        if r and (best is None or len(r[0]) > len(best[0])):
            best = r
    tv, tb = text_extract(page_text)
    if tv and (best is None or ("kcal" not in best[0] and "kcal" in tv)):
        best = (tv, tb)
    if best and not energy_ok(best[0]):
        best = None
    return name, (best[0] if best else None), (best[1] if best else None)


def crawl(domain, brand, category, limit=400):
    urls = [u for u in sitemap_urls(domain) if looks_product(u)]
    if not urls:
        urls = sitemap_urls(domain)
    urls = urls[:limit]
    print("%s: %d candidate pages" % (domain, len(urls)), flush=True)
    out, seen = [], set()

    def work(u):
        h = get(u)
        if not h:
            return None
        n, vals, basis = parse_page(h)
        if not vals or not n or len(n) < 3:
            return None
        key = (brand, str(len(vals)), tuple(sorted(vals.items())))
        return {"source": brand, "source_url": u,
                "panel_source": "%s – موقع الشركة (%s)" % (brand, basis),
                "barcode": None, "name": n, "brand": brand, "category": category,
                "unit": "مل" if "ml" in (basis or "") else "جم",
                "package_g": None, "additives": [], "values": vals, "_key": key}
    with ThreadPoolExecutor(max_workers=6) as ex:
        for r in ex.map(work, urls):
            if r and r["_key"] not in seen:
                seen.add(r["_key"])
                r.pop("_key")
                out.append(r)
    slug = re.sub(r"\W+", "_", domain)
    path = os.path.join(DATA, "site_%s.json" % slug)
    json.dump(out, open(path, "w", encoding="utf-8"), ensure_ascii=False)
    print("%s: %d products with a panel -> %s" % (domain, len(out), path), flush=True)


if __name__ == "__main__":
    if len(sys.argv) < 4:
        print(__doc__)
        sys.exit(1)
    crawl(sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 400)
