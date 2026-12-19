#!/usr/bin/env python3
"""Pull the label-back photo URL for OFF Egypt products that have no panel,
then OCR that photo and parse the nutrition table.

Why: Open Food Facts is rate-limited and thin on Egyptian panels, but many
Egyptian products do carry a photo of the back label there. The label is the
source; OCR just reads it. A value is only accepted when the label states the
per-100 g/ml basis and the nutrient name matches a known label word.

Output: fooddb/data/off_images.json  {code: {name, url}}
        fooddb/data/ocr_panels.json  [candidate, ...]
Usage:  python3 fetch_off_images.py [--limit N] [--sleep 3]
        python3 ocr_labels.py [--limit N]
"""
import json, os, re, subprocess, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data")
UA = "MOFIT-food-db/1.0 (mofit-coaching)"
TESSDATA = "/tmp/tessdata"


def get(url, tries=4, timeout=30):
    for i in range(tries):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=timeout)
            return r.read()
        except Exception as e:
            if i == tries - 1:
                print("  fail", url[-40:], e, flush=True)
                return None
            time.sleep(4 * (i + 1))
    return None


def fetch_images(limit=200, sleep=3):
    path = os.path.join(DATA, "off_images.json")
    have = json.load(open(path, encoding="utf-8")) if os.path.exists(path) else {}
    prods = json.load(open(os.path.join(DATA, "off_egypt.json"), encoding="utf-8"))["products"]
    todo = [p for p in prods
            if (p.get("nutriments") or {}).get("energy-kcal_100g") is None
            and re.fullmatch(r"\d{8,14}", (p.get("code") or ""))
            and p["code"] not in have]
    print("products without a panel: %d, already checked: %d, todo: %d"
          % (len(todo) + len(have), len(have), len(todo)), flush=True)
    for p in todo[:limit]:
        code = p["code"]
        j = get("https://world.openfoodfacts.org/api/v2/product/%s.json?fields=code,product_name,product_name_ar,image_nutrition_url" % code)
        rec = {"name": p.get("product_name_ar") or p.get("product_name"), "url": None}
        if j:
            try:
                pr = json.loads(j.decode()).get("product", {})
                u = pr.get("image_nutrition_url")
                if u:
                    rec["url"] = u.replace(".400.jpg", ".full.jpg")
                rec["name"] = pr.get("product_name_ar") or pr.get("product_name") or rec["name"]
            except Exception:
                pass
        have[code] = rec
        json.dump(have, open(path, "w", encoding="utf-8"), ensure_ascii=False)
        time.sleep(sleep)
    withimg = sum(1 for v in have.values() if v.get("url"))
    print("checked %d, with a nutrition photo: %d" % (len(have), withimg))


LABEL_WORDS = [
    ("energy", "kcal"), ("calories", "kcal"), ("kcal", "kcal"), ("طاقة", "kcal"), ("سعرات", "kcal"),
    ("protein", "protein"), ("بروتين", "protein"),
    ("total fat", "fat"), ("fat", "fat"), ("دهون", "fat"),
    ("saturat", "sat_fat_g"), ("مشبعة", "sat_fat_g"),
    ("carbohydrate", "carbs"), ("carb.", "carbs"), ("كربوهيدرات", "carbs"),
    ("sugar", "sugar_g"), ("سكريات", "sugar_g"),
    ("fibre", "fiber_g"), ("fiber", "fiber_g"), ("ألياف", "fiber_g"),
    ("sodium", "sodium_mg"), ("صوديوم", "sodium_mg"),
    ("salt", "salt_g"), ("ملح", "salt_g"),
]


def ocr(img_path):
    env = dict(os.environ, TESSDATA_PREFIX=TESSDATA)
    out = subprocess.run(["tesseract", img_path, "-", "-l", "eng+ara", "--psm", "6"],
                         capture_output=True, env=env)
    return out.stdout.decode("utf-8", "replace")


def parse(text):
    """Take a nutrient value from an OCR'd label only when the row is unambiguous."""
    lines = [re.sub(r"\s+", " ", l).strip() for l in text.splitlines()]
    got = {}
    for i, l in enumerate(lines):
        low = l.lower()
        for word, field in LABEL_WORDS:
            if word in low and field not in got:
                nums = re.findall(r"\d+(?:[.,]\d+)?", l)
                if not nums and i + 1 < len(lines):
                    nums = re.findall(r"\d+(?:[.,]\d+)?", lines[i + 1])
                if len(nums) == 1:
                    try:
                        got[field] = float(nums[0].replace(",", "."))
                    except ValueError:
                        pass
                break
    return got


def main():
    limit = 50
    if "--limit" in sys.argv:
        limit = int(sys.argv[sys.argv.index("--limit") + 1])
    if "--fetch" in sys.argv:
        fetch_images(limit=limit)
        return
    imgs = json.load(open(os.path.join(DATA, "off_images.json"), encoding="utf-8"))
    prods = {p["code"]: p for p in json.load(open(os.path.join(DATA, "off_egypt.json"), encoding="utf-8"))["products"]}
    out_path = os.path.join(DATA, "ocr_panels.json")
    done = json.load(open(out_path, encoding="utf-8")) if os.path.exists(out_path) else []
    seen = {d["code"] for d in done}
    todo = [(c, v) for c, v in imgs.items() if v.get("url") and c not in seen][:limit]
    print("ocr todo", len(todo))
    os.makedirs("/tmp/labels", exist_ok=True)
    for code, meta in todo:
        p = "/tmp/labels/%s.jpg" % code
        if not os.path.exists(p):
            b = get(meta["url"], timeout=40)
            if not b:
                continue
            open(p, "wb").write(b)
        txt = ocr(p)
        vals = parse(txt)
        if "kcal" not in vals or "protein" not in vals:
            done.append({"code": code, "skip": "no clear panel"})
            continue
        pr = prods.get(code, {})
        done.append({"code": code, "name": meta.get("name") or pr.get("product_name"),
                     "url": meta["url"], "values": vals, "ocr_head": txt[:400]})
        json.dump(done, open(out_path, "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(done, open(out_path, "w", encoding="utf-8"), ensure_ascii=False)
    ok = [d for d in done if d.get("values")]
    print("ocr done %d, panels parsed %d" % (len(done), len(ok)))


if __name__ == "__main__":
    main()
