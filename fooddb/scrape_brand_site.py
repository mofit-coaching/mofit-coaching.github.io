#!/usr/bin/env python3
"""Brand websites that publish the panel as a "Per 100 g" table.

Edita (edita.com.eg) prints one accordion per product: the title carries the
product name, the answer carries a four-row table (protein, fats, carbohydrates,
energy). We read both the English and the Arabic page so a product gets an Arabic
name where the brand publishes one.

Output: data/brand_sites.json
Usage:  python3 scrape_brand_site.py
"""
import json, os, re, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data")
UA = "Mozilla/5.0 (compatible; MOFIT-food-db/1.0)"

EDITA = ["bake-rolz", "bake-stix", "forni", "freska", "hohos", "mimix", "molto",
         "oniro", "tiger-tail", "todo", "twinkies"]


def get(url, tries=3):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            return urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "replace")
        except Exception:
            time.sleep(1.5 * (i + 1))
    return None


def strip(s):
    s = re.sub(r"<[^>]+>", " ", s)
    s = s.replace("&amp;", "&").replace("&nbsp;", " ").replace("&#8217;", "'")
    return re.sub(r"\s+", " ", s).strip()


def parse_edita(html):
    """[(product name, {field: value})] from one Edita brand page."""
    out = []
    for block in html.split('<div class="question">')[1:]:
        t = re.search(r'<div class="title[^"]*"[^>]*>(.*?)</div>', block, flags=re.S)
        if not t:
            continue
        name = strip(t.group(1))
        name = re.sub(r"^.*?\.(?:png|jpg|webp|svg)\s*", "", name)  # drop the img tag residue
        name = strip(name)
        tab = re.search(r"<table.*?</table>", block, flags=re.S)
        if not tab:
            continue
        rows = re.findall(r"<tr>(.*?)</tr>", tab.group(0), flags=re.S)
        vals = {}
        for r in rows:
            cells = [strip(c) for c in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", r, flags=re.S)]
            if len(cells) < 2:
                continue
            label, val = cells[0].lower(), cells[1]
            m = re.search(r"\d+(?:\.\d+)?", val)
            if not m:
                continue
            v = float(m.group(0))
            if "protein" in label or "بروتين" in label:
                vals["protein"] = v
            elif "fat" in label or "دهون" in label:
                vals["fat"] = v
            elif "carbo" in label or "كربو" in label:
                vals["carbs"] = v
            elif "energy" in label or "kcal" in label or "سعر" in label or "طاقة" in label:
                vals["kcal"] = v
            elif "sugar" in label or "سكر" in label:
                vals["sugar_g"] = v
            elif "fib" in label or "ألياف" in label:
                vals["fiber_g"] = v
            elif "sodium" in label or "صوديوم" in label:
                vals["sodium_mg"] = v
            elif "salt" in label or "ملح" in label:
                vals["salt_g"] = v
        if "kcal" in vals or "protein" in vals:
            out.append((name, vals))
    return out


def main():
    out = []
    for slug in EDITA:
        en_url = "https://edita.com.eg/our-brands/%s/" % slug
        ar_url = "https://edita.com.eg/ar/our-brands/%s/" % slug
        en = get(en_url)
        ar = get(ar_url)
        en_rows = parse_edita(en) if en else []
        ar_rows = parse_edita(ar) if ar else []
        brand = slug.replace("-", " ").title()
        for i, (name, vals) in enumerate(en_rows):
            # only trust the Arabic name when the Arabic table at the same position
            # carries the same numbers, otherwise the pages are out of step
            ar_name = None
            if i < len(ar_rows) and ar_rows[i][1] == vals:
                ar_name = ar_rows[i][0]
            out.append({
                "source": "Edita",
                "source_url": en_url,
                "panel_source": "Edita – موقع الشركة (القيم لكل ١٠٠ جم)",
                "name": (ar_name or name).strip(),
                "name_en": name,
                "brand": brand,
                "category": "حلويات",
                "unit": "جم",
                "barcode": None,
                "package_g": None,
                "additives": [],
                "values": vals,
            })
        print("%-12s en %2d, ar %2d" % (slug, len(en_rows), len(ar_rows)), flush=True)
        time.sleep(0.5)
    json.dump(out, open(os.path.join(DATA, "brand_sites.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print("saved %d brand-site products" % len(out))


if __name__ == "__main__":
    main()
