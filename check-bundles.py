#!/usr/bin/env python3
"""Guard for MOFIT's bundled JS.

After the split, the live app runs JS from mf-b/*.js bundles, not from the
loose source files. Editing a source file without rebuilding its bundle ships
nothing, silently. This script fails when that has happened.

Run from the repo root:  python3 check-bundles.py
Exit 0 = every source file is inside the bundle that should carry it.
Exit 1 = at least one file diverges (or a script tag double-loads code).
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
LOADER = os.path.join(ROOT, "mf-load.js")
SHELL = os.path.join(ROOT, "sw.js")
INDEX = os.path.join(ROOT, "index.html")


def index_assets():
    """Every local stylesheet and script index.html links, as the URL the browser
    asks for (no leading slash, ?v= tag kept)."""
    if not os.path.exists(INDEX):
        return []
    text = read(INDEX)
    urls = []
    for tag in re.findall(r"<link\b[^>]*>", text, re.I | re.S):
        if not re.search(r"rel\s*=\s*[\"']?[^\"'>]*stylesheet", tag, re.I):
            continue
        href = re.search(r"href\s*=\s*[\"']([^\"']+)[\"']", tag, re.I)
        if href:
            urls.append(href.group(1))
    urls += re.findall(r"<script\b[^>]*\bsrc\s*=\s*[\"']([^\"']+)[\"']", text, re.I)
    clean = []
    for url in urls:
        url = url.strip()
        if not url or url.startswith(("http://", "https://", "//", "data:")):
            continue
        url = url.lstrip("/")
        if url not in clean:
            clean.append(url)
    return clean


def css_asset_refs(urls):
    """Files a stylesheet pulls in itself: @font-face files, background art, sprites.
    Fragments (url(#iiGg)), data: and http(s) are not files and are skipped."""
    out = []
    for url in urls:
        path = url.split("?")[0]
        if not path.endswith(".css"):
            continue
        full = os.path.join(ROOT, path)
        if not os.path.exists(full):
            continue
        for ref in re.findall(r"url\(\s*[\"']?([^\"')]+)[\"']?\s*\)", read(full)):
            ref = ref.strip()
            if (not ref or ref.startswith(("data:", "http://", "https://", "//", "#"))
                    or ref.lower().startswith("%23")):
                continue
            rel = os.path.normpath(os.path.join(os.path.dirname(path), ref.split("?")[0])).replace("\\", "/")
            if rel.startswith("./"):
                rel = rel[2:]
            if os.path.exists(os.path.join(ROOT, rel)) and rel not in out:
                out.append(rel)
    return out


def shell_missing_assets():
    """A stylesheet or script index.html links, or a file those stylesheets pull in,
    that the precache list does not carry. The runtime cache hides this for anyone who
    has opened the app online; a first-ever offline open is the one that shows it."""
    if not os.path.exists(SHELL):
        return []
    m = re.search(r"const SHELL_CORE=\[(.*?)\];", read(SHELL), re.S)
    if not m:
        return []
    have = set(re.findall(r'"([^"]+)"', m.group(1)))
    wanted = index_assets()
    for ref in css_asset_refs([u.split("?")[0] for u in have]):
        if ref not in wanted:
            wanted.append(ref)
    return [u for u in wanted if u not in have]


def read(path):
    with open(path, encoding="utf-8", errors="replace") as fh:
        return fh.read()


def build_id_problems():
    """Every build id the shipped code carries, against build.json.

    Three places must agree: build.json (what the site says it is), the BUILD
    constant selfheal carries inside whatever bundle holds it, and the V the
    loader and the worker ask for. They are written together by
    build-bundles.py; a hand-pushed commit or an edited bundle breaks one of
    them, and selfheal then reloads the app onto a build the page already is.
    """
    try:
        site = str(json.loads(read(os.path.join(ROOT, "build.json")))["build"])
    except Exception:
        return [("build.json", "BUILD ID: build.json is missing or unreadable")]
    out = []
    seen = 0
    bdir = os.path.join(ROOT, "mf-b")
    for name in sorted(os.listdir(bdir)) if os.path.isdir(bdir) else []:
        if not name.endswith(".js"):
            continue
        for found in re.findall(r'var BUILD="([^"]+)"', read(os.path.join(bdir, name))):
            seen += 1
            if found != site:
                out.append((name, "BUILD ID: mf-b/%s carries BUILD=\"%s\" but build.json "
                                  "says \"%s\" — run build-bundles.py and commit the bundles"
                                  % (name, found, site)))
    for name, pattern in (("mf-load.js", r'var V="([^"]+)"'), ("sw.js", r'^const V="([^"]+)"')):
        m = re.search(pattern, read(os.path.join(ROOT, name)), re.M)
        if m:
            seen += 1
            if m.group(1) != site:
                out.append((name, "BUILD ID: %s carries V=\"%s\" but build.json says \"%s\""
                                  % (name, m.group(1), site)))
    if not seen:
        out.append(("none", "BUILD ID: no build id found in any bundle — is this the right tree?"))
    return out


def main():
    if not os.path.exists(LOADER):
        print("no mf-load.js in", ROOT)
        return 1
    loader = read(LOADER)
    m = re.search(r"var M=(\{.*?\});", loader, re.S)
    if not m:
        print("mf-load.js has no M manifest")
        return 1
    manifest = json.loads(m.group(1))
    extra = re.search(r"var EXTRA=(\[.*?\]);", loader, re.S)
    extra = json.loads(extra.group(1)) if extra else []

    bundles = {}
    problems = []
    checked = 0
    for bundle, files in manifest.items():
        path = os.path.join(ROOT, "mf-b", bundle + ".js")
        if not os.path.exists(path):
            problems.append("missing bundle file: mf-b/%s.js" % bundle)
            continue
        body = read(path)
        bundles[bundle] = body
        for name in files:
            src_path = os.path.join(ROOT, name)
            if not os.path.exists(src_path):
                problems.append("manifest lists %s but the file is gone" % name)
                continue
            src = read(src_path).strip()
            if not src:
                continue
            checked += 1
            if src not in body:
                problems.append(
                    "STALE BUNDLE: %s differs from its copy in mf-b/%s.js "
                    "(rebuild the bundle)" % (name, bundle)
                )

    # a source file that a <script src> also loads runs twice
    index = os.path.join(ROOT, "index.html")
    if os.path.exists(index):
        tags = {
            u.lstrip("/").split("?")[0]
            for u in re.findall(r'<script[^>]*src="([^"]+)"', read(index))
            if not u.startswith("http")
        }
        for bundle, files in manifest.items():
            for name in files:
                if name in tags:
                    problems.append(
                        "DOUBLE LOAD: %s is a <script src> in index.html and "
                        "inside mf-b/%s.js" % (name, bundle)
                    )
        for name in extra:
            if not os.path.exists(os.path.join(ROOT, name)):
                problems.append("loader appends %s but the file is gone" % name)

    # a build id that disagrees with build.json: the Dec 29 incident. selfheal compares
    # its own BUILD with build.json and navigates the whole app onto the newer build when
    # they differ — so a bundle built from an older source than the site reloaded every
    # fresh open 1.2s after it rendered, and on a weak connection that navigation is the
    # browser's own error page instead of the app. A stale id must never ship silently.
    for name, bad in build_id_problems():
        problems.append(bad)

    # a linked file the precache list is missing: the offline hole
    for name in shell_missing_assets():
        problems.append(
            "SHELL MISSING: index.html links %s but sw.js's precache list does not "
            "carry it (a cold offline open comes up without it)" % name
        )

    for p in problems:
        print(p)
    print("%d source files checked, %d bundles, %d problem(s)"
          % (checked, len(bundles), len(problems)))
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
