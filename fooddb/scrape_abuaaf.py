#!/usr/bin/env python3
"""Abu Auf (abuauf.com) — nutrition from the label image on each product page.

Every product page carries a printed "Nutrition Facts" image (clean studio
render, English rows). We download it, OCR it with tesseract, and keep a product
only when the label states its serving size in grams and the panel is complete
enough to check (energy vs macros). Per-serving values are converted to 100 g.

Output: data/site_abuaaf.json (candidate shape) and data/abuaaf_ocr.json (the raw
OCR text per product, so every number can be traced back to its label).
Usage: python3 scrape_abuaaf.py [limit]
"""
import json, os, re, subprocess, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data")
IMG = os.path.join(DATA, "abuaaf_img")
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/122"}
os.makedirs(IMG, exist_ok=True)


def get(u, t=25):
    for _ in range(2):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t).read()
        except Exception:
            pass
    return None


def product_urls(limit):
    x = get("https://www.abuauf.com/sitemap.xml")
    if not x:
        return []
    locs = [m.decode() if isinstance(m, bytes) else m for m in re.findall(rb"<loc>([^<]*)</loc>", x or b"")]
    subs = [l for l in locs if l.endswith(".xml")]
    urls = []
    for s in subs[:12]:
        y = get(s)
        if y:
            urls += [m.decode() if isinstance(m, bytes) else m for m in re.findall(rb"<loc>([^<]*)</loc>", y)]
    urls += [m.decode() if isinstance(m, bytes) else m for m in re.findall(rb"<loc>([^<]*)</loc>", x)]
    prods = sorted({u for u in urls if "/products/" in u})
    return prods[:limit] if limit else prods


def page_info(u):
    h = get(u)
    if not h:
        return None
    h = h.decode("utf-8", "replace")
    name = None
    m = re.search(r"<h1[^>]*>(.*?)</h1>", h, re.S)
    if m:
        name = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", m.group(1))).strip()
    sku = None
    m = re.search(r"SKU:?\s*</?[^>]*>\s*(\d{8,14})", h)
    if not m:
        m = re.search(r"\b(62\d{11})\b", h)
    if m:
        sku = m.group(1)
    img = None
    i = h.find("Nutritional Values")
    if i > 0:
        seg = h[i:i + 4000]
        m = re.search(r'<img[^>]+src="([^"]+)"', seg)
        if m:
            img = m.group(1)
    return {"url": u, "name": name, "sku": sku, "img": img}


NUM = r"(\d+(?:[.,]\d+)?)"
ROWS = [("kcal", r"(?:calories|energy)"), ("fat", r"total fat"), ("sat_fat_g", r"saturated"),
        ("trans_fat_g", r"trans fat"), ("cholesterol_mg", r"cholesterol"), ("sodium_mg", r"sodium"),
        ("carbs", r"total carbohydrate"), ("fiber_g", r"dietary fib"), ("sugar_g", r"total sugar"),
        ("added_sugar_g", r"added sugar"), ("protein", r"protein")]


def ocr(path):
    try:
        r = subprocess.run(["tesseract", path, "-", "--psm", "6", "-l", "eng"],
                           capture_output=True, text=True, timeout=60)
        return r.stdout
    except Exception:
        return ""


def parse_label(t):
    t = t.replace("\u2019", "'")
    t = re.sub(r"\s+", " ", t)                      # labels and values sit on separate lines
    t = re.sub(r"\bO\s*(gm|g|mg)\b", r"0 \1", t)   # OCR reads a zero as the letter O
    m = re.search(r"serving size\s*[\(\[]?\s*" + NUM + r"\s*(gm|g|ml)", t, re.I)
    if not m:
        return None, None
    sw = float(m.group(1).replace(",", "."))
    if not (5 <= sw <= 400):
        return None, None
    vals = {}
    for f, label in ROWS:
        mm = re.search(label + r"[\s\S]{0,80}?" + NUM + r"\s*(gm|g|mg|ml|cal|kcal)", t, re.I)
        if not mm:
            continue
        v = float(mm.group(1).replace(",", "."))
        u = mm.group(2).lower()
        if f == "kcal" and u not in ("cal", "kcal"):
            continue
        if f in ("fat", "sat_fat_g", "trans_fat_g", "carbs", "fiber_g", "sugar_g", "added_sugar_g", "protein"):
            if u == "mg":
                v = round(v / 1000, 3)
            elif u not in ("gm", "g"):
                continue
        vals[f] = v
    if "kcal" not in vals or len(vals) < 4:
        return None, None
    per100 = {k: round(v * 100.0 / sw, 2) for k, v in vals.items()}
    calc = 4 * (per100.get("protein") or 0) + 4 * (per100.get("carbs") or 0) + 9 * (per100.get("fat") or 0)
    k = per100["kcal"]
    if calc > 20 and abs(k - calc) > max(60, 0.35 * max(k, calc)):
        return None, None
    return per100, sw


def main():
    limit = int(sys.argv[1]) if len(sys.argv) > 1 else 40
    urls = product_urls(limit)
    print("product pages:", len(urls), flush=True)
    out, ocrs = [], {}
    def work(u):
        info = page_info(u)
        if not info or not info["img"] or not info["name"]:
            return None
        safe = re.sub(r"\W+", "_", u.split("/products/")[-1])[:60]
        path = os.path.join(IMG, safe + ".webp")
        if not os.path.exists(path):
            b = get(info["img"], 40)
            if not b:
                return None
            open(path, "wb").write(b)
        txt = ocr(path)
        vals, sw = parse_label(txt)
        if not vals:
            return None
        ocrs[u] = txt[:1500]
        return {"source": "أبو عوف", "source_url": u,
                "panel_source": "أبو عوف – صورة الملحق الغذائي على صفحة المنتج (قراءة آلية، حصة %s جم→١٠٠ جم)" % sw,
                "barcode": info["sku"], "name": info["name"], "brand": "أبو عوف",
                "category": "مكسرات وبذور", "unit": "جم", "package_g": None,
                "additives": [], "values": vals}
    with ThreadPoolExecutor(max_workers=5) as ex:
        for r in ex.map(work, urls):
            if r:
                out.append(r)
    json.dump(out, open(os.path.join(DATA, "site_abuaaf.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    json.dump(ocrs, open(os.path.join(DATA, "abuaaf_ocr.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print("products with a readable label:", len(out))
    for r in out[:10]:
        print("  ", r["name"][:45], "|", r["barcode"], "|", r["values"])


if __name__ == "__main__":
    main()
