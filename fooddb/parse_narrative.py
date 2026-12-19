#!/usr/bin/env python3
"""IamDieter pages that carry the panel as prose instead of a table.

Older IamDieter product cards state the package values in a sentence, e.g.
"تحتوي عبوة ... 68 جم على 261.6 سعرة حرارية ... و11.6 جم بروتين و3.4 جم دهون".
We read those numbers and convert to per-100 g, and we only keep a record when
the package size is stated, energy and at least two macros were found, and the
macros roughly agree with the stated energy (otherwise the sentence was misread).

Output: data/iamdieter_prose.json
Usage:  python3 parse_narrative.py [--workers 5] [--limit N]
"""
import json, os, re, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data")
UA = "MOFIT-food-db/1.0 (mofit-coaching)"
AR = str.maketrans("٠١٢٣٤٥٦٧٨٩٫", "0123456789.")

NUM = r"(\d+(?:[.,]\d+)?)"

PATTERNS = [
    ("kcal", [NUM + r"\s*سعرة حرارية", NUM + r"\s*سعر حراري", NUM + r"\s*kcal"]),
    ("protein", [NUM + r"\s*(?:جم|جرام)\s*بروتين", r"بروتين\s*[:：]?\s*" + NUM]),
    ("fat", [NUM + r"\s*(?:جم|جرام)\s*دهون", r"دهون\s*[:：]?\s*" + NUM]),
    ("carbs", [NUM + r"\s*(?:جم|جرام)\s*كربوهيدرات", r"كربوهيدرات\s*[:：]?\s*" + NUM]),
    ("sugar_g", [NUM + r"\s*(?:جم|جرام)\s*سكر", r"سكريات\s*[:：]?\s*" + NUM]),
    ("fiber_g", [NUM + r"\s*(?:جم|جرام)\s*ألياف", r"ألياف\s*[:：]?\s*" + NUM]),
    ("sodium_mg", [NUM + r"\s*ملجم\s*صوديوم", r"صوديوم\s*[:：]?\s*" + NUM]),
]
PKG = [r"بحجم\s*" + NUM + r"\s*(جم|جرام|مل)", r"عبوة[^.]{0,40}?" + NUM + r"\s*(جم|جرام|مل)",
       r"مغلف[^.]{0,40}?" + NUM + r"\s*(جم|جرام|مل)", r"وزن[^.]{0,20}?" + NUM + r"\s*(جم|جرام|مل)"]


def text_of(html):
    h = re.sub(r"<script.*?</script>", " ", html, flags=re.S)
    h = re.sub(r"<style.*?</style>", " ", h, flags=re.S)
    m = re.search(r"<article.*?</article>", h, flags=re.S) or re.search(r"<main.*?</main>", h, flags=re.S)
    s = m.group(0) if m else h
    s = re.sub(r"<[^>]+>", " ", s)
    s = s.replace("&nbsp;", " ")
    return re.sub(r"\s+", " ", s).translate(AR)


def parse(html):
    t = text_of(html)
    pkg = None
    for p in PKG:
        m = re.search(p, t)
        if m:
            try:
                pkg = float(m.group(1).replace(",", "."))
                break
            except ValueError:
                pass
    vals = {}
    for field, pats in PATTERNS:
        for p in pats:
            m = re.search(p, t)
            if m:
                try:
                    v = float(m.group(1).replace(",", "."))
                except ValueError:
                    continue
                if 0 <= v < 100000:
                    vals[field] = v
                break
    return pkg, vals


def work(rec):
    url = rec["url"]
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        html = urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "replace")
    except Exception as e:
        return {"url": url, "error": str(e)[:60]}
    pkg, vals = parse(html)
    if not pkg or "kcal" not in vals:
        return {"url": url, "skip": "no package size or energy"}
    macros = [k for k in ("protein", "fat", "carbs") if k in vals]
    if len(macros) < 2:
        return {"url": url, "skip": "fewer than two macros"}
    # energy check: macros must roughly explain the stated kcal
    calc = 4 * vals.get("protein", 0) + 4 * vals.get("carbs", 0) + 9 * vals.get("fat", 0)
    if calc and abs(calc - vals["kcal"]) / max(vals["kcal"], 1) > 0.35:
        return {"url": url, "skip": "energy does not match macros", "vals": vals, "pkg": pkg}
    per100 = {k: round(v * 100.0 / pkg, 2) for k, v in vals.items() if k != "sodium_mg"}
    if "sodium_mg" in vals:
        per100["sodium_mg"] = round(vals["sodium_mg"] * 100.0 / pkg, 1)
    return {"url": url, "package_g": pkg, "values": per100, "package_values": vals}


def main():
    workers, limit = 5, None
    args = sys.argv[1:]
    if "--workers" in args:
        workers = int(args[args.index("--workers") + 1])
    if "--limit" in args:
        limit = int(args[args.index("--limit") + 1])
    src = json.load(open(os.path.join(DATA, "iamdieter.json"), encoding="utf-8"))
    todo = [r for r in src if r.get("error") == "no_table"]
    if limit:
        todo = todo[:limit]
    out = os.path.join(DATA, "iamdieter_prose.json")
    done = json.load(open(out, encoding="utf-8")) if os.path.exists(out) else []
    seen = {d["url"] for d in done}
    todo = [r for r in todo if r["url"] not in seen]
    print("prose pages todo", len(todo), flush=True)
    with ThreadPoolExecutor(max_workers=workers) as ex:
        for i, r in enumerate(ex.map(work, todo), 1):
            done.append(r)
            if i % 100 == 0:
                print("  %d/%d" % (i, len(todo)), flush=True)
                json.dump(done, open(out, "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(done, open(out, "w", encoding="utf-8"), ensure_ascii=False)
    ok = [d for d in done if d.get("values")]
    print("done %d, parsed %d" % (len(done), len(ok)))


if __name__ == "__main__":
    main()
