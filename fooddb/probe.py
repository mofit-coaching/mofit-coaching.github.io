#!/usr/bin/env python3
"""Quick probe: for each domain, is there a sitemap, how many product-looking
URLs, and does a sample product page carry a nutrition panel?"""
import json, re, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122 Safari/537.36"
KW = re.compile(r"nutrition|nutritional|per\s*100\s*(?:g|ml)|الغذائ|لكل\s*100|القيم الغذائية|حقائق غذائية", re.I)


def get(url, timeout=15):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "ar,en"})
        r = urllib.request.urlopen(req, timeout=timeout)
        return r.getcode(), r.read().decode("utf-8", "replace")
    except Exception as e:
        return getattr(e, "code", 0) or 0, ""


def probe(domain):
    out = {"domain": domain, "home": 0, "title": "", "sitemap_urls": 0, "product_urls": 0,
           "sample": "", "sample_nutri": False}
    code, html = get("https://" + domain + "/")
    out["home"] = code
    m = re.search(r"<title[^>]*>(.*?)</title>", html, re.S | re.I)
    if m:
        out["title"] = re.sub(r"\s+", " ", m.group(1)).strip()[:80]
    urls = []
    for p in ("/sitemap.xml", "/sitemap_index.xml", "/wp-sitemap.xml", "/product-sitemap.xml", "/sitemap-index.xml"):
        c, x = get("https://" + domain + p)
        if c == 200 and "<loc" in x:
            locs = re.findall(r"<loc>\s*(.*?)\s*</loc>", x)
            for s in [l for l in locs if l.endswith(".xml")][:8]:
                c2, y = get(s)
                if c2 == 200:
                    urls += re.findall(r"<loc>\s*(.*?)\s*</loc>", y)
            urls += [l for l in locs if not l.endswith(".xml")]
            break
    urls = sorted(set(urls))
    out["sitemap_urls"] = len(urls)
    prod = [u for u in urls if re.search(r"/(product|products|brand|brands|our-|shop|item|p|en/product)/", u)]
    out["product_urls"] = len(prod)
    for u in (prod or urls)[:4]:
        c, h = get(u)
        if c == 200 and KW.search(re.sub(r"<[^>]+>", " ", h)):
            out["sample"], out["sample_nutri"] = u, True
            break
    else:
        if prod:
            out["sample"] = prod[0]
    return out


if __name__ == "__main__":
    domains = sys.argv[1:]
    with ThreadPoolExecutor(max_workers=10) as ex:
        for r in ex.map(probe, domains):
            print(json.dumps(r, ensure_ascii=False), flush=True)
