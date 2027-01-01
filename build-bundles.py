#!/usr/bin/env python3
"""Rebuild MOFIT's mf-b/*.js bundles from the loose source files.

The app ships JS from the bundles, not from the loose files: index.html loads
mf-load.js, and mf-load.js loads mf-b/<screen>.js. The loose .js files at the
repo root are inert once a file is in a bundle, so editing one ships nothing
until its bundle is rebuilt. This is that rebuild.

    python3 build-bundles.py                 rebuild with the current build id
    python3 build-bundles.py --tag split4    rebuild and bump every build id
    python3 build-bundles.py --check         rebuild in memory, report, write nothing

The build id lives in six places and they must agree, so --tag rewrites all six:
build.json, sw.js (V), selfheal.js (BUILD), mf-load.js (V), the mf-load.js?v=
tag in index.html, and the header of every bundle. It also rewrites the ?v= tags
on the URLs inside sw.js's SHELL0/SHELL_CORE precache lists: a cold offline open
only finds a bundle in the cache when the precached URL is the one the loader
asks for, so a stale tag there means an app that boots online and not offline.
After every run the shell lists are audited, and any URL still carrying a build
id other than the current one stops the build with a non-zero exit.

The precache lists in sw.js are no longer hand-kept: every stylesheet and script
index.html links is put into SHELL0/SHELL_CORE by this script, because a linked
file the list does not carry is a cold offline open with no design layer — the
runtime cache hides the hole for anyone who has opened the app online before.
The audit fails both ways: a listed build id that disagrees with the build, and
a linked file the list is missing.

Run check-bundles.py after this, and before any merge.
"""
import argparse
import datetime
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
LOADER = os.path.join(ROOT, "mf-load.js")
SHELL = os.path.join(ROOT, "sw.js")
INDEX = os.path.join(ROOT, "index.html")


def read(path):
    with open(path, encoding="utf-8", errors="replace") as fh:
        return fh.read()


def write(path, text):
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(text)


def parse_loader():
    loader = read(LOADER)
    m = re.search(r"var M=(\{.*?\});", loader, re.S)
    if not m:
        sys.exit("mf-load.js has no M manifest")
    manifest = json.loads(m.group(1))
    v = re.search(r'var V="([^"]+)"', loader)
    if not v:
        sys.exit("mf-load.js has no var V")
    return manifest, v.group(1), loader


def build_bundle(name, files, build):
    """One bundle: a header line, then each source as

        /* ---- name.js ---- */
        ;<the file, byte for byte>

    Blocks are separated by a blank line. The leading ; is a statement guard: a
    file that starts with ( or [ still terminates the previous one."""
    blocks = []
    used = 0
    for src_name in files:
        path = os.path.join(ROOT, src_name)
        if not os.path.exists(path):
            print("  ! manifest lists %s but the file is gone (skipped)" % src_name)
            continue
        src = read(path)
        if not src.strip():
            continue
        blocks.append("/* ---- %s ---- */\n;%s" % (src_name, src))
        used += 1
    head = "/* MOFIT screen bundle: %s (build %s) */\n" % (name, build)
    if not blocks:
        return head, 0
    return head + "\n" + "\n\n".join(blocks), used


def bump(build_id, loader, old_id):
    """Rewrite the build id in every place that carries one."""
    changed = []

    path = os.path.join(ROOT, "build.json")
    write(path, json.dumps({"build": build_id}, separators=(",", ":")))
    changed.append("build.json")

    for name, pattern, repl in [
        ("sw.js", r'(^const V=")[^"]+(";)', None),
        ("selfheal.js", r'(var BUILD=")[^"]+(";)', None),
    ]:
        path = os.path.join(ROOT, name)
        text = read(path)
        new, n = re.subn(pattern, lambda m, b=build_id: m.group(1) + b + m.group(2),
                         text, count=1, flags=re.M)
        if n:
            write(path, new)
            changed.append(name)

    new_loader, n = re.subn(r'(var V=")[^"]+(";)',
                            lambda m: m.group(1) + build_id + m.group(2), loader, count=1)
    if n:
        write(LOADER, new_loader)
        changed.append("mf-load.js")

    # the precache lists carry the id on every URL (?v=...), and the loader asks
    # for the same shape; leave them behind and offline open misses the cache
    shell = os.path.join(ROOT, "sw.js")
    text = read(shell)
    # any date-shaped id on a shell JS URL is ours to correct, not only the previous
    # one: a tag left two builds behind heals here instead of failing the audit
    new_shell, n_shell = re.subn(r"(\.js\?v=)\d{8}-[A-Za-z0-9.]+(?=[\"'])",
                                 lambda m: m.group(1) + build_id, text)
    if n_shell:
        write(shell, new_shell)
        changed.append("sw.js shell tags (%d)" % n_shell)

    index = os.path.join(ROOT, "index.html")
    text = read(index)
    new, n = re.subn(r"(mf-load\.js\?v=)[^\"']+", lambda m: m.group(1) + build_id, text)
    new, n2 = re.subn(r"(selfheal\.js\?v=)[^\"']+", lambda m: m.group(1) + build_id, new)
    if n or n2:
        write(index, new)
        changed.append("index.html")
    return changed


def index_assets():
    """Every local stylesheet and script index.html links, in the order the page
    asks for them, as the URL the browser will request (no leading slash). The
    precache list has to carry exactly these strings, ?v= tag and all: a linked
    file it does not carry is a cold offline open with no design layer."""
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


def shell_urls(name, text=None):
    """The URLs in one sw.js shell list."""
    text = read(SHELL) if text is None else text
    m = re.search(r"const " + name + r"=\[(.*?)\];", text, re.S)
    return re.findall(r'"([^"]+)"', m.group(1)) if m else []


def css_asset_refs(urls=None):
    """Files the precached stylesheets pull in themselves: @font-face files, background
    art, sprites. They are not in index.html, so a link-derived list never sees them,
    and a cold offline open comes up with the layout but the wrong type and empty
    boxes where the art should be.

    url() also carries fragment references such as url(#iiGg) — an SVG filter or
    gradient defined in the page, not a file — so anything starting with #, %23,
    data: or http(s) is skipped, or the build would fetch assets that do not exist."""
    if urls is None:
        urls = shell_urls("SHELL_CORE")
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
            if not os.path.exists(os.path.join(ROOT, rel)):
                continue
            if rel not in out:
                out.append(rel)
    return out


def sync_shell():
    """Put every asset index.html links, and every file those stylesheets pull in
    themselves, into the precache lists. Deriving the list from the page is the
    point: a hand-kept array drifts the moment a new stylesheet is linked, and the
    drift is invisible until a cold offline open."""
    text = read(SHELL)
    assets = index_assets()
    for ref in css_asset_refs():
        if ref not in assets:
            assets.append(ref)
    added = []
    for name in ("SHELL0", "SHELL_CORE"):
        m = re.search(r"(const " + name + r"=\[)(.*?)(\];)", text, re.S)
        if not m:
            continue
        have = re.findall(r'"([^"]+)"', m.group(2))
        missing = [u for u in assets if u not in have]
        if not missing:
            continue
        add = "".join(',"%s"' % u for u in missing)
        text = text[:m.start()] + m.group(1) + m.group(2).rstrip() + add + m.group(3) + text[m.end():]
        added.extend(missing)
    if added:
        write(SHELL, text)
    return added


def sync_bundles(build_id, manifest):
    """Every bundle in the manifest has to be in the precache lists under the current
    build id. A bundle the shell does not carry is a cold offline open with no screen
    (motion.js was exactly that): the runtime cache hides it for anyone who has opened
    that screen online before."""
    text = read(SHELL)
    added = []
    for name in manifest:
        url = "mf-b/%s.js?v=%s" % (name, build_id)
        for arr in ("SHELL0", "SHELL_CORE"):
            m = re.search(r"(const " + arr + r"=\[)(.*?)(\];)", text, re.S)
            if not m:
                continue
            have = re.findall(r'"([^"]+)"', m.group(2))
            if url in have:
                continue
            stale = [u for u in have if u.split("?")[0] == "mf-b/%s.js" % name]
            body = m.group(2)
            for old in stale:
                body = body.replace('"%s",' % old, '').replace(',"%s"' % old, '')
            text = text[:m.start()] + m.group(1) + body.rstrip() + ',"%s"' % url + m.group(3) + text[m.end():]
            added.append("%s %s" % (arr, url))
    if added:
        write(SHELL, text)
    return added


def shell_missing_assets():
    """Assets index.html links, and files its stylesheets pull in, that the precache
    list does not carry."""
    have = set(shell_urls("SHELL_CORE"))
    wanted = index_assets()
    for ref in css_asset_refs():
        if ref not in wanted:
            wanted.append(ref)
    return [u for u in wanted if u not in have]


def shell_tag_problems(build_id):
    """Every URL in sw.js's SHELL0/SHELL_CORE that carries a build id must carry
    the current one. Anything else is a cold-offline miss waiting to happen."""
    path = os.path.join(ROOT, "sw.js")
    if not os.path.exists(path):
        return []
    text = read(path)
    problems = []
    count = 0
    for name in ("SHELL0", "SHELL_CORE"):
        m = re.search(r"const " + name + r"=\[(.*?)\];", text, re.S)
        if not m:
            continue
        for url in re.findall(r'"([^"]+)"', m.group(1)):
            # only JS is versioned by the build id. Stylesheets and media carry their
            # own per-file revision (cine.css?v=20261201-ghfix2), which is not ours to police.
            if not url.split("?")[0].endswith(".js"):
                continue
            tag = re.search(r"[?&]v=([^&\"]+)", url)
            if not tag:
                continue
            value = tag.group(1)
            if re.match(r"^\d{8}-", value):
                count += 1
                if value != build_id:
                    problems.append("%s: %s carries ?v=%s, build id is %s"
                                    % (name, url, value, build_id))
    return problems, count


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tag", help="new build id as <tag> (today's date is prepended) or as "
                                   "YYYYMMDD-<tag> (used as given); default: keep the current one")
    ap.add_argument("--build", help="exact new build id, instead of --tag")
    ap.add_argument("--check", action="store_true", help="report only, write nothing")
    args = ap.parse_args()

    manifest, current, loader = parse_loader()
    if args.build:
        build_id = args.build
    elif args.tag:
        # a value that already carries a date is the whole id; prepending another
        # date turned "20261225-ship1" into "20261225-20261225-ship1"
        if re.match(r"^\d{8}-", args.tag):
            build_id = args.tag
        else:
            build_id = datetime.date.today().strftime("%Y%m%d") + "-" + args.tag
    else:
        build_id = current

    print("build id: %s%s" % (build_id, "" if build_id == current else "  (was %s)" % current))

    # The build id has to move in the loose files before the bundles are made,
    # or the bundles would carry the old selfheal.js and check-bundles.py would
    # call them stale the moment they were written.
    if build_id != current:
        if args.check:
            print("would bump the build id to %s" % build_id)
        else:
            print("bumped: %s" % ", ".join(bump(build_id, loader, current)))

    written = []
    total = 0
    for name, files in manifest.items():
        text, used = build_bundle(name, files, build_id)
        total += used
        path = os.path.join(ROOT, "mf-b", name + ".js")
        old = read(path) if os.path.exists(path) else None
        if old != text:
            written.append(name)
            if not args.check:
                write(path, text)
    print("%d source files -> %d bundles; %d bundle(s) %s"
          % (total, len(manifest), len(written),
             "would change" if args.check else "changed"))

    # the precache list follows the page, not a hand-kept array
    if args.check:
        missing = shell_missing_assets()
        if missing:
            print("would add %d linked asset(s) to the shell: %s" % (len(missing), ", ".join(missing)))
    else:
        added = sync_shell()
        bundles_added = sync_bundles(build_id, manifest)
        if bundles_added:
            print("precached %d bundle(s) the shell was missing: %s" % (len(bundles_added), ", ".join(bundles_added)))
        if added:
            print("shell: added %d linked asset(s): %s" % (len(added), ", ".join(added)))

    missing = shell_missing_assets()
    if missing:
        print("SHELL MISSING: index.html links files the precache list does not carry")
        for u in missing[:20]:
            print("  " + u)
        return 1
    print("shell covers all %d link(s) in index.html and %d file(s) its stylesheets pull in"
          % (len(index_assets()), len(css_asset_refs())))

    problems, count = shell_tag_problems(build_id)
    if problems:
        print("SHELL TAG MISMATCH: the precache lists disagree with the build id")
        for p in problems[:20]:
            print("  " + p)
        if len(problems) > 20:
            print("  ... and %d more" % (len(problems) - 20))
        return 1
    print("shell tags: %d URL(s) in SHELL0/SHELL_CORE, every build id on %s" % (count, build_id))
    print("now run: python3 check-bundles.py")
    return 0


if __name__ == "__main__":
    sys.exit(main())
