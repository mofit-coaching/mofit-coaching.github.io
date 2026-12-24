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


def read(path):
    with open(path, encoding="utf-8", errors="replace") as fh:
        return fh.read()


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

    for p in problems:
        print(p)
    print("%d source files checked, %d bundles, %d problem(s)"
          % (checked, len(bundles), len(problems)))
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
