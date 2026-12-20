#!/usr/bin/env python3
"""For each domain: pull a few product pages and report whether the page carries
a nutrition panel in text (kcal/energy + a basis line)."""
import json, re, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122 Safari/537.36",
      "Accept-Language": "ar,en;q=0.9"}
AR = str.maketrans("٠١٢٣٤٥٦٧٨٩٫", "0123456789.")


def get(u, t=20):
    try:
        return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t).read().decode("utf-8", "replace")
    except Exception:
        return None


def txt(h):
    h = re.sub(r"<script.*?</script>|<style.*?</style>", " ", h, flags=re.S | re.I)
    h = re.sub(r"<[^>]+>", " ", h)
    h = h.replace("&nbsp;", " ").replace("&amp;", "&")
    return re.sub(r"\s+", " ", h).translate(AR)


def sitemap(domain):
    urls = []
    for p in ("/sitemap.xml", "/sitemap_index.xml", "/wp-sitemap.xml", "/product-sitemap.xml"):
        x = get("https://" + domain + p)
        if not x or "<loc" not in x:
            continue
        locs = re.findall(r"<loc>\s*(.*?)\s*</loc>", x)
        for s in [l for l in locs if l.endswith(".xml")][:10]:
            y = get(s)
            if y:
                urls += re.findall(r"<loc>\s*(.*?)\s*</loc>", y)
        urls += [l for l in locs if not l.endswith(".xml")]
        break
    return sorted(set(urls))


def score(domain, n=6):
    urls = sitemap(domain)
    prod = [u for u in urls if re.search(r"/(product|products|brand|brands|our-|shop|item|p)/", u)]
    prod = prod or urls
    best = None
    def work(u):
        h = get(u)
        if not h:
            return None
        t = txt(h)
        has_kcal = bool(re.search(r"(kcal|calorie|كالوري|سعرة|سعرات|طاقة)", t, re.I))
        has100 = bool(re.search(r"(per\s*100|100\s*(?:g|ml|جم|مل)|لكل\s*100)", t, re.I))
        return (has_kcal + has100, has_kcal, has100, u, t)
    with ThreadPoolExecutor(max_workers=6) as ex:
        for r in ex.map(work, prod[:n]):
            if r and (best is None or r[0] > best[0]):
                best = r
    if not best:
        print(json.dumps({"domain": domain, "urls": len(urls), "prod": len(prod), "panel": False}))
        return
    _, hk, h100, u, t = best
    i = re.search(r"(nutrition|الغذائ|kcal|كالوري|سعرة)", t, re.I)
    print(json.dumps({"domain": domain, "urls": len(urls), "prod": len(prod), "panel": bool(hk and h100),
                      "sample": u, "kcal": hk, "basis100": h100,
                      "ctx": t[max(0, i.start() - 80): i.start() + 400] if i else ""}, ensure_ascii=False))


if __name__ == "__main__":
    for d in sys.argv[1:]:
        score(d)
