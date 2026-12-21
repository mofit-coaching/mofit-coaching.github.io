#!/usr/bin/env python3
"""Apply the collected Egyptian packaged products to the MOFIT foods table.

Rules this script enforces:
  * a candidate that matches an existing food is NEVER inserted again
    (barcode first, then normalized Arabic name, then brand+name);
  * existing values are never overwritten - only empty (NULL) fields are filled,
    and every fill writes the old value into food_fill_undo first;
  * a number is only written when a source carried it;
  * no row is deleted.

Usage: python3 apply.py [--dry]
"""
import json, os, re, sys, unicodedata
import psycopg2, psycopg2.extras

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data")
DSN = os.environ.get("MOFIT_DSN") or (
    "host=aws-1-eu-west-1.pooler.supabase.com port=5432 user=postgres.bqxyyrmtufureewxneoe "
    "dbname=postgres sslmode=require")

CAT_MAP_IAM = {
    "مخبوزات وحلويات": "حلويات",
    "ألبان وأجبان وزبادي": "بيض وألبان",
    "مشروبات وعصائر": "مشروبات",
    "مقرمشات وتسالي": "سناكس",
    "صلصات ومقبلات": "صوصات وإضافات",
    "نودلز ورز وبقوليات": "مخبوزات وحبوب",
    "سعرات الخضروات والفواكه": "خضروات",
    "مجمدات ولحوم": "لحوم ودواجن",
    "سعرات المنتجات": "منتجات سوبر ماركت متنوعة",
}
SKIP_IAM = {"بدائل صحية وحسابات", "وصفات غذائية", "أدلة وأنظمة دايت", "كافيهات",
            "سعرات المطاعم", None}

OFF_CAT = [
    ("beverage", "مشروبات"), ("water", "مشروبات"), ("juice", "مشروبات"), ("soda", "مشروبات"),
    ("dair", "بيض وألبان"), ("yogurt", "بيض وألبان"), ("milk", "بيض وألبان"),
    ("cheese", "أجبان"), ("snack", "سناكس"), ("crisp", "سناكس"), ("chip", "سناكس"),
    ("biscuit", "حلويات"), ("cookie", "حلويات"), ("cake", "حلويات"), ("chocolate", "حلويات"),
    ("candy", "حلويات"), ("sweet", "حلويات"), ("ice-cream", "حلويات"),
    ("bread", "مخبوزات وحبوب"), ("bakery", "مخبوزات وحبوب"), ("pasta", "مخبوزات وحبوب"),
    ("rice", "مخبوزات وحبوب"), ("cereal", "مخبوزات وحبوب"), ("flour", "مخبوزات وحبوب"),
    ("sauce", "صوصات وإضافات"), ("condiment", "صوصات وإضافات"), ("spice", "صوصات وإضافات"),
    ("oil", "دهون وزيوت"), ("fat", "دهون وزيوت"),
    ("meat", "لحوم ودواجن"), ("chicken", "لحوم ودواجن"), ("poultry", "لحوم ودواجن"),
    ("fish", "أسماك ومأكولات بحرية"), ("seafood", "أسماك ومأكولات بحرية"),
    ("canned", "منتجات سوبر ماركت متنوعة"), ("legume", "بقوليات"), ("nut", "مكسرات وبذور"),
    ("coffee", "مشروبات"), ("tea", "مشروبات"), ("baby", "منتجات سوبر ماركت متنوعة"),
    ("supplement", "مكملات غذائية"), ("protein", "بروتين"),
]

NUT_FIELDS = ["kcal", "protein", "carbs", "fat", "sat_fat_g", "sugar_g", "fiber_g",
              "sodium_mg", "salt_g", "calcium_mg", "potassium_mg", "magnesium_mg",
              "iron_mg", "zinc_mg", "cholesterol_mg", "trans_fat_g", "added_sugar_g"]


def norm(s):
    s = str(s or "").lower()
    s = unicodedata.normalize("NFKC", s)
    s = re.sub(r"[\u064B-\u065F\u0670\u0640]", "", s)
    s = (s.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ٱ", "ا")
          .replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي"))
    s = re.sub(r"[^\w\u0600-\u06FF]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def clean_name(n):
    n = (n or "").strip()
    n = re.sub(r"^سعرات\s+", "", n)
    n = re.sub(r"\s*[:：].*$", "", n)
    n = re.sub(r"\s+", " ", n).strip(" -–—|")
    return n


def clean_brand(b):
    if not b:
        return None
    b = b.replace("←", "").replace("→", "").strip()
    b = re.sub(r"^(?:xx|en|fr|ar):", "", b, flags=re.I).strip()
    return b or None


def num(v):
    if v is None:
        return None
    try:
        f = float(v)
    except (TypeError, ValueError):
        return None
    if f != f or f < 0 or f > 100000:
        return None
    return round(f, 3)


def cand_from_iam(rec):
    cat = rec.get("category")
    if cat in SKIP_IAM or cat is None:
        return None
    name = clean_name(rec.get("name"))
    if not name or len(name) < 3:
        return None
    c = {
        "source": "IamDieter",
        "source_url": rec["url"],
        "panel_source": "IamDieter – بطاقة المنتج (قراءة من ملصق المنتج)",
        "barcode": None,
        "name": name,
        "brand": clean_brand(rec.get("brand")),
        "category": CAT_MAP_IAM.get(cat, "منتجات سوبر ماركت متنوعة"),
        "unit": "مل" if rec.get("basis") == "ml" else "جم",
        "package_g": num(rec.get("package_g")),
        "additives": [],
    }
    for f in NUT_FIELDS:
        v = num(rec.get(f))
        if v is not None:
            c[f] = v
    # a panel with no energy is not a usable panel
    if "kcal" not in c and "protein" not in c:
        return None
    return c


def cand_from_off(p):
    code = (p.get("code") or "").strip()
    name = (p.get("product_name_ar") or "").strip()
    if not name:
        name = (p.get("product_name") or "").strip()
    name = clean_name(name)
    if not name or len(name) < 3 or name in (".", "-"):
        return None
    n = p.get("nutriments") or {}
    cat = "منتجات سوبر ماركت متنوعة"
    for tag in (p.get("categories_tags") or p.get("categories") or []):
        t = tag.lower()
        for key, val in OFF_CAT:
            if key in t:
                cat = val
                break
        if cat != "منتجات سوبر ماركت متنوعة":
            break
    c = {
        "source": "Open Food Facts – مصر",
        "source_url": "https://world.openfoodfacts.org/product/%s" % code if code else None,
        "panel_source": "Open Food Facts – بيانات مفتوحة (ODbL)",
        "barcode": code if re.fullmatch(r"\d{8,14}", code or "") else None,
        "name": name,
        "brand": clean_brand(((p.get("brands") or [""])[0] if isinstance(p.get("brands"), list)
                              else str(p.get("brands") or "")).split(",")[0]),
        "category": cat,
        "unit": "مل" if any("drink" in t or "water" in t or "beverage" in t
                           for t in (p.get("categories_tags") or [])) else "جم",
        "package_g": None,
        "additives": [a for a in (p.get("additives_tags") or [])],
    }
    def g(k):
        return num(n.get(k))
    kcal = g("energy-kcal_100g")
    if kcal is None and n.get("energy_100g") is not None:
        kcal = num(float(n["energy_100g"]) / 4.184)
    if kcal is not None:
        c["kcal"] = kcal
    for k, f in [("proteins_100g", "protein"), ("carbohydrates_100g", "carbs"),
                 ("fat_100g", "fat"), ("saturated-fat_100g", "sat_fat_g"),
                 ("sugars_100g", "sugar_g"), ("fiber_100g", "fiber_g"),
                 ("salt_100g", "salt_g"), ("added-sugars_100g", "added_sugar_g"),
                 ("trans-fat_100g", "trans_fat_g"), ("cholesterol_100g", "cholesterol_mg")]:
        v = g(k)
        if v is not None:
            c[f] = v
    sod = g("sodium_100g")
    if sod is not None:
        c["sodium_mg"] = round(sod * 1000, 2)
    if "kcal" not in c and "protein" not in c:
        return None
    return c


def main():
    dry = "--dry" in sys.argv
    conn = psycopg2.connect(DSN)
    cur = conn.cursor()

    # existing rows
    cur.execute("""select id,name,brand,barcode,unit,kcal,protein,carbs,fat,sat_fat_g,sugar_g,
                   fiber_g,sodium_mg,salt_g,calcium_mg,potassium_mg,magnesium_mg,iron_mg,zinc_mg,
                   cholesterol_mg,trans_fat_g,added_sugar_g,source,source_url,panel_source,
                   category,notes,package_g from foods""")
    cols = [d[0] for d in cur.description]
    existing = [dict(zip(cols, r)) for r in cur.fetchall()]
    # rows hidden on purpose must never be re-created by a later run
    try:
        cur.execute("select coalesce(barcode,''), name from foods_hidden")
        hidden_bc = {r[0] for r in cur.fetchall() if r[0]}
        cur.execute("select name from foods_hidden")
        hidden_nm = {norm(r[0]) for r in cur.fetchall() if r[0]}
    except Exception:
        hidden_bc, hidden_nm = set(), set()
    by_barcode, by_name, by_bn = {}, {}, {}
    for r in existing:
        if r["barcode"]:
            by_barcode[str(r["barcode"]).strip()] = r
        m = re.search(r"باركود\s*(\d{8,14})", r.get("notes") or "")
        if m and m.group(1) not in by_barcode:
            by_barcode[m.group(1)] = r
        nm = norm(r["name"])
        if nm:
            by_name.setdefault(nm, r)
            bn = (norm(r["brand"]), nm)
            by_bn.setdefault(bn, r)
    print("existing foods: %d (barcodes %d, names %d)" % (len(existing), len(by_barcode), len(by_name)))

    candidates = []
    bs_path = os.path.join(DATA, "brand_sites.json")
    if os.path.exists(bs_path):
        for b in json.load(open(bs_path, encoding="utf-8")):
            c = {
                "source": b["source"], "source_url": b["source_url"],
                "panel_source": b["panel_source"], "barcode": b.get("barcode"),
                "name": b["name"], "brand": b["brand"], "category": b["category"],
                "unit": b.get("unit") or "جم", "package_g": b.get("package_g"),
                "additives": b.get("additives") or [],
            }
            for f in NUT_FIELDS:
                v = (b.get("values") or {}).get(f)
                if v is not None:
                    c[f] = v
            if "kcal" in c or "protein" in c:
                candidates.append(c)
    # brand/store sites scraped with scrape_multi.py (same candidate shape)
    for fn in sorted(os.listdir(DATA)):
        if not fn.startswith("site_") or not fn.endswith(".json"):
            continue
        for b in json.load(open(os.path.join(DATA, fn), encoding="utf-8")):
            c = {
                "source": b["source"], "source_url": b["source_url"],
                "panel_source": b["panel_source"], "barcode": b.get("barcode"),
                "name": b["name"], "brand": b["brand"], "category": b["category"],
                "unit": b.get("unit") or "جم", "package_g": b.get("package_g"),
                "additives": b.get("additives") or [],
            }
            for f in NUT_FIELDS:
                v = (b.get("values") or {}).get(f)
                if v is not None:
                    c[f] = v
            if "kcal" in c or "protein" in c:
                candidates.append(c)

    iam = json.load(open(os.path.join(DATA, "iamdieter.json"), encoding="utf-8"))
    for r in iam:
        if "error" in r:
            continue
        c = cand_from_iam(r)
        if c:
            candidates.append(c)
    off = json.load(open(os.path.join(DATA, "off_egypt.json"), encoding="utf-8"))["products"]
    det_path = os.path.join(DATA, "off_details.json")
    if os.path.exists(det_path):
        det = json.load(open(det_path, encoding="utf-8"))
        have = {p.get("code") for p in off}
        extra = [v for k, v in det.items() if v and k not in have]
        off = off + extra
        print("details file adds %d products" % len(extra))
    for p in off:
        c = cand_from_off(p)
        if c:
            candidates.append(c)
    p622 = os.path.join(DATA, "off_622.json")
    if os.path.exists(p622):
        n622 = 0
        for p in json.load(open(p622, encoding="utf-8"))["products"]:
            cats = " ".join(p.get("categories_tags") or []).lower()
            if any(b in cats for b in ("cosmetic", "personal", "hygiene", "cleaning",
                                       "pet-", "cat-food", "dog-food", "non-food", "beauty",
                                       "shampoo", "soap", "detergent", "toothpaste",
                                       "deodorant", "perfume", "supplement")):
                continue
            c = cand_from_off(p)
            if not c:
                continue
            nm = c["name"]
            if len(nm) < 4 or nm.startswith("xx:") or not c.get("barcode"):
                continue
            # a real panel: energy plus at least one macro
            if not c.get("kcal") or c["kcal"] <= 0:
                continue
            if not any(c.get(f) for f in ("protein", "carbs", "fat")):
                continue
            if len(nm) > 70 or any(w in nm for w in ("فوائد", "طرق", "وصفات", "مقال")):
                continue
            calc = 4 * (c.get("protein") or 0) + 4 * (c.get("carbs") or 0) + 9 * (c.get("fat") or 0)
            if calc > 20 and abs(c["kcal"] - calc) > max(60, 0.35 * max(c["kcal"], calc)):
                continue
            c["match_mode"] = "barcode"   # only an identical GTIN may be filled from this set
            c["source"] = "Open Food Facts – باركود 622 (بيانات مجتمعية غير مُتحقَّقة من الملصق)"
            c["panel_source"] = "Open Food Facts – بيانات مفتوحة (ODbL)، لكل ١٠٠ جم"
            candidates.append(c)
            n622 += 1
        print("off_622 candidates: %d" % n622)

    print("candidates: %d (IamDieter %d, OFF %d)"
          % (len(candidates), sum(1 for c in candidates if c["source"] == "IamDieter"),
             sum(1 for c in candidates if c["source"] != "IamDieter")))

    stats = {"new": 0, "matched": 0, "skipped": 0, "fills": 0, "additive_links": 0}
    new_rows, fills, links, staging = [], [], [], []
    seen_new_keys = set()

    for c in candidates:
        if (c.get("barcode") and c["barcode"] in hidden_bc) or norm(c["name"]) in hidden_nm:
            stats["skipped"] += 1
            continue
        hit = None
        if c["barcode"] and c["barcode"] in by_barcode:
            hit = by_barcode[c["barcode"]]
        if not hit and c.get("match_mode") != "barcode":
            nm = norm(c["name"])
            if len(nm) >= 3 and nm in by_name:
                hit = by_name[nm]
            elif c["brand"] and (norm(c["brand"]), nm) in by_bn:
                hit = by_bn[(norm(c["brand"]), nm)]
        if hit:
            stats["matched"] += 1
            staging.append((c, "matched", hit["id"]))
            for f in NUT_FIELDS + ["barcode", "brand", "source_url", "panel_source", "category", "package_g"]:
                if c.get(f) is not None and hit.get(f) in (None, ""):
                    fills.append((hit["id"], f, c[f], c["source_url"]))
                    hit[f] = c[f]  # so a second source cannot fill it again in this run
            if c["additives"]:
                links.append((hit["id"], c["additives"], c["source_url"]))
            continue
        # new product
        key = (c["barcode"] or "", norm(c["brand"]), norm(c["name"]), c.get("package_g"))
        if key in seen_new_keys:
            stats["skipped"] += 1
            staging.append((c, "skipped", None))
            continue
        seen_new_keys.add(key)
        stats["new"] += 1
        new_rows.append(c)
        staging.append((c, "inserted", None))

    print("new %(new)d, matched %(matched)d, skipped %(skipped)d, fills %(fills)d, additive links %(additive_links)d"
          % stats if False else "new %d, matched %d, skipped %d, fills %d, additive sets %d"
          % (stats["new"], stats["matched"], stats["skipped"], len(fills), len(links)))

    if dry:
        from collections import Counter
        print("fills by field:", dict(Counter(f for _, f, _, _ in fills).most_common()))
        print("new by source:", dict(Counter(c["source"] for c in new_rows).most_common()))
        for c in new_rows[:12]:
            print("  NEW", c["source"][:28], "|", c["name"][:40], "|", c.get("brand"), "|",
                  c.get("kcal"), c.get("protein"), c.get("carbs"), c.get("fat"))
        print("dry run - nothing written")
        return

    # staging
    psycopg2.extras.execute_values(cur,
        "insert into food_import_staging(source,source_url,barcode,name_ar,brand,category,payload,status,matched_food_id) values %s",
        [(c["source"], c["source_url"], c["barcode"], c["name"], c["brand"], c["category"],
          json.dumps({k: v for k, v in c.items() if k != "additives"}, ensure_ascii=False), st, mid)
         for c, st, mid in staging], page_size=200)

    # fills on existing rows: bulk, guarded per field, undo recorded in the same statement
    cur.execute("create temp table _cand(food_id bigint, field text, value text, src text) on commit drop")
    if fills:
        psycopg2.extras.execute_values(
            cur, "insert into _cand(food_id,field,value,src) values %s",
            [(fid, f, str(val), src) for fid, f, val, src in fills], page_size=500)
    for f in NUT_FIELDS + ["barcode", "brand", "source_url", "panel_source", "category", "package_g"]:
        cast = "::numeric" if f in NUT_FIELDS + ["package_g"] else "::text"
        cur.execute("""
            with u as (
              update foods x set {f} = c.value{cast}
              from _cand c
              where c.food_id = x.id and c.field = '{f}' and x.{f} is null
              returning x.id, c.value, c.src
            )
            insert into food_fill_undo(food_id, field, old_value, new_value, source_url)
            select id, '{f}', null, value, src from u
        """.format(f=f, cast=cast))
        stats["fills"] += cur.rowcount if cur.rowcount and cur.rowcount > 0 else 0

    # new rows: one bulk insert that returns the ids, in the same order as the values
    add_links = []
    if new_rows:
        cols = ["name", "unit", "brand", "category", "barcode", "source", "source_url",
                "panel_source", "package_g", "product_key", "notes"] + NUT_FIELDS
        vals = []
        for c in new_rows:
            row = {f: c.get(f) for f in NUT_FIELDS}
            row.update({
                "name": c["name"], "unit": c["unit"], "brand": c["brand"], "category": c["category"],
                "barcode": c["barcode"], "source": c["source"], "source_url": c["source_url"],
                "panel_source": c["panel_source"], "package_g": c.get("package_g"),
                "product_key": "|".join(x for x in [norm(c["brand"]), norm(c["name"]),
                                                    str(c.get("package_g") or "")] if x),
                "notes": ("باركود %s" % c["barcode"]) if c["barcode"] else None,
            })
            vals.append([row[k] for k in cols])
        sql = "insert into foods(%s) values %%s returning id" % ",".join(cols)
        ids = psycopg2.extras.execute_values(cur, sql, vals, page_size=100, fetch=True)
        for c, (fid,) in zip(new_rows, ids):
            if c["additives"]:
                add_links.append((fid, c["additives"], c["source_url"]))

    # additive links
    cur.execute("select e_number from additives")
    known = {r[0] for r in cur.fetchall()}
    from additives import canonical
    link_rows = []
    for fid, tags, src in links + add_links:
        nums = {canonical(t) for t in tags}
        for n in nums:
            if n in known:
                link_rows.append((fid, n))
    if link_rows:
        psycopg2.extras.execute_values(
            cur, "insert into food_additives(food_id,e_number) values %s on conflict do nothing",
            link_rows, page_size=500)
        stats["additive_links"] = len(link_rows)

    conn.commit()
    cur.execute("select count(*) from foods")
    total = cur.fetchone()[0]
    cur.execute("select count(*) from food_additives")
    links_total = cur.fetchone()[0]
    print("committed. foods now %d, additive links %d" % (total, links_total))
    json.dump(stats, open(os.path.join(DATA, "apply_stats.json"), "w"), ensure_ascii=False)


if __name__ == "__main__":
    main()
