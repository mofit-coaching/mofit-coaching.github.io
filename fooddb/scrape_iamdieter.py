#!/usr/bin/env python3
"""IamDieter (iamdieter.com) product-page scraper for the MOFIT Egyptian product layer.

Every page carries the product's label panel as an HTML table: the first table is
"per 100 g / per package". We keep the per-100 g column, the package weight from the
table header, the brand (linked /food-companies/<brand>/), the category and the page URL.

Output: fooddb/data/iamdieter.json  (one object per product, only sourced numbers)
Usage:  python3 scrape_iamdieter.py [--limit N] [--workers 4]
"""
import json, os, re, sys, time, random
import urllib.request, urllib.error, urllib.parse
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
URLS = os.path.join(HERE, "data", "iamdieter_urls.json")
OUT = os.path.join(HERE, "data", "iamdieter.json")
UA = "MOFIT-food-db/1.0 (mofit-coaching; nutrition data for a coaching app)"

SKIP_SLUGS = {
    "من-نحن-اي-ام-دايتر", "تواصل-معنا", "إخلاء-مسؤولية", "الخصوصية", "privacy-policy",
}

# Arabic label nutrient -> our field. Longest match wins.
NUTRIENTS = [
    ("السعرات الحرارية", "kcal"),
    ("الطاقة", "kcal"),
    ("البروتين", "protein"),
    ("الدهون المشبعة", "sat_fat_g"),
    ("الدهون المتحولة", "trans_fat_g"),
    ("الدهون الكلية", "fat"),
    ("الدهون", "fat"),
    ("الكربوهيدرات الكلية", "carbs"),
    ("الكربوهيدرات", "carbs"),
    ("السكريات الكلية", "sugar_g"),
    ("السكر المضاف", "added_sugar_g"),
    ("السكريات", "sugar_g"),
    ("الألياف الغذائية", "fiber_g"),
    ("الألياف", "fiber_g"),
    ("الكوليسترول", "cholesterol_mg"),
    ("الصوديوم", "sodium_mg"),
    ("الملح", "salt_g"),
    ("البوتاسيوم", "potassium_mg"),
    ("الكالسيوم", "calcium_mg"),
    ("الحديد", "iron_mg"),
    ("المغنيسيوم", "magnesium_mg"),
    ("الزنك", "zinc_mg"),
    ("فيتامين أ", "vitamin_a_iu"),
    ("فيتامين د3", "vitamin_d_iu"),
    ("فيتامين د", "vitamin_d_iu"),
    ("فيتامين سي", "vitamin_c_mg"),
    ("فيتامين ج", "vitamin_c_mg"),
]

AR_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩٫", "0123456789.")


def num(txt):
    """First number in a label cell, or None."""
    if txt is None:
        return None
    t = str(txt).translate(AR_DIGITS)
    t = t.replace("\u066b", ".").replace(",", ".")
    m = re.search(r"-?\d+(?:\.\d+)?", t)
    if not m:
        return None
    try:
        v = float(m.group(0))
    except ValueError:
        return None
    if v < 0 or v > 100000:
        return None
    return v


def strip_tags(s):
    s = re.sub(r"<[^>]+>", " ", s)
    s = s.replace("&nbsp;", " ").replace("&amp;", "&").replace("&quot;", '"').replace("&#8217;", "'")
    return re.sub(r"\s+", " ", s).strip()


def fetch(url, tries=3):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "ar,en"})
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read().decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            if e.code in (404, 410):
                return None
            time.sleep(1.5 * (i + 1))
        except Exception:
            time.sleep(1.5 * (i + 1))
    return None


def parse(url, html):
    rec = {"url": url}
    # brand from the company link
    m = re.search(r'href="/food-companies/([^/"]+)/"', html)
    rec["brand_slug"] = urllib.parse.unquote(m.group(1)) if m else None
    m = re.search(r'href="/food-companies/[^/"]+/"[^>]*>(.*?)</a>', html, flags=re.S)
    rec["brand"] = strip_tags(m.group(1)) if m else None
    # category from breadcrumb
    m = re.search(r'<nav class="breadcrumbs".*?</nav>', html, flags=re.S)
    rec["category"] = None
    if m:
        links = re.findall(r'<a href="/category/[^"]*"[^>]*>(.*?)</a>', m.group(0), flags=re.S)
        if links:
            rec["category"] = strip_tags(links[-1])
    # name: h1, minus a trailing "الفرق..." style subtitle after a colon
    m = re.search(r"<h1[^>]*>(.*?)</h1>", html, flags=re.S)
    name = strip_tags(m.group(1)) if m else None
    if not name:
        m = re.search(r'<meta property="og:title" content="([^"]*)"', html)
        name = m.group(1) if m else None
    rec["name_full"] = name
    rec["name"] = re.split(r"\s*[:：]\s*", name)[0].strip() if name else None

    tables = re.findall(r"<table.*?</table>", html, flags=re.S)
    if not tables:
        return None
    t = tables[0]
    head = re.search(r"<thead>(.*?)</thead>", t, flags=re.S)
    heads = [strip_tags(x) for x in re.findall(r"<th[^>]*>(.*?)</th>", head.group(1), flags=re.S)] if head else []
    # package weight from the header, e.g. "لكل عبوة 150 جم" / "لكل 100 مل"
    pkg = None
    per_basis = "g"
    for h in heads[1:]:
        m = re.search(r"(\d+(?:\.\d+)?)\s*(جم|جرام|مل|ملل)", h)
        if m and pkg is None:
            pkg = float(m.group(1))
            per_basis = "ml" if "مل" in m.group(2) else "g"
    # if the only header says 100 مل, the panel is per 100 ml
    if not pkg and any("100 مل" in h for h in heads):
        per_basis = "ml"
    rows = re.findall(r"<tr>(.*?)</tr>", t, flags=re.S)
    vals = {}
    raw_rows = []
    for r in rows:
        cells = re.findall(r"<t[hd][^>]*>(.*?)</t[hd]>", r, flags=re.S)
        if len(cells) < 2:
            continue
        label = strip_tags(cells[0])
        cell = strip_tags(cells[1])
        raw_rows.append([label, cell])
        for ar, key in NUTRIENTS:
            if label.startswith(ar) or ar in label:
                v = num(cell)
                if v is not None and key not in vals:
                    vals[key] = v
                break
    if "kcal" not in vals and "protein" not in vals:
        return None
    rec.update(vals)
    rec["package_g"] = pkg
    rec["basis"] = per_basis
    rec["table_headers"] = heads
    rec["raw_rows"] = raw_rows
    # a page may carry a second, comparison table; ignore it on purpose
    return rec


def work(url):
    html = fetch(url)
    if not html:
        return {"url": url, "error": "fetch"}
    try:
        r = parse(url, html)
    except Exception as e:
        return {"url": url, "error": "parse: %s" % e}
    if not r:
        return {"url": url, "error": "no_table"}
    return r


def main():
    limit = None
    workers = 4
    args = sys.argv[1:]
    for i, a in enumerate(args):
        if a == "--limit":
            limit = int(args[i + 1])
        if a == "--workers":
            workers = int(args[i + 1])
    urls = json.load(open(URLS, encoding="utf-8"))
    urls = [u for u in urls if urllib.parse.unquote(u.rstrip("/").split("/")[-1]) not in SKIP_SLUGS]
    if limit:
        urls = urls[:limit]
    done = {}
    if os.path.exists(OUT):
        try:
            for r in json.load(open(OUT, encoding="utf-8")):
                done[r["url"]] = r
        except Exception:
            pass
    todo = [u for u in urls if u not in done]
    print("urls %d, cached %d, todo %d" % (len(urls), len(done), len(todo)), flush=True)
    out = list(done.values())
    with ThreadPoolExecutor(max_workers=workers) as ex:
        for i, r in enumerate(ex.map(work, todo), 1):
            out.append(r)
            if i % 50 == 0:
                print("  %d/%d" % (i, len(todo)), flush=True)
                json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False)
    ok = [r for r in out if "error" not in r]
    print("saved %d records, %d with panels, %d errors" % (len(out), len(ok), len(out) - len(ok)))


if __name__ == "__main__":
    main()
