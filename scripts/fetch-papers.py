#!/usr/bin/env python3
"""Fetch the exact research snapshot used by the deep dives (standard library only)."""
import argparse
import concurrent.futures
import hashlib
import json
from pathlib import Path
import sys
import urllib.request

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = json.loads((ROOT / "research/papers.json").read_text())
PAPERS = {paper["id"]: paper for paper in MANIFEST["papers"]}


def fetch(paper):
    target = ROOT / "research/papers" / (paper["id"] + ".pdf")
    expected = paper["sha256"]
    if target.exists() and hashlib.sha256(target.read_bytes()).hexdigest() == expected:
        return f"cached  {target.relative_to(ROOT)}"
    request = urllib.request.Request(paper["pdf"], headers={"User-Agent": "Quaternions-research/1.0"})
    with urllib.request.urlopen(request, timeout=60) as response:
        data = response.read()
    if not data.startswith(b"%PDF-"):
        raise ValueError(f"{paper['id']}: source did not return a PDF")
    actual = hashlib.sha256(data).hexdigest()
    if actual != expected:
        raise ValueError(f"{paper['id']}: checksum mismatch ({actual}); review the source before updating the manifest")
    target.parent.mkdir(parents=True, exist_ok=True)
    partial = target.with_suffix(".part")
    partial.write_bytes(data)
    partial.replace(target)
    return f"fetched {target.relative_to(ROOT)} ({len(data):,} bytes)"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ids", nargs="*", help="paper IDs; omit to fetch all")
    args = parser.parse_args()
    unknown = set(args.ids) - PAPERS.keys()
    if unknown:
        parser.error("unknown paper IDs: " + ", ".join(sorted(unknown)))
    selected = [PAPERS[key] for key in args.ids] if args.ids else list(PAPERS.values())
    failed = False
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        futures = {pool.submit(fetch, paper): paper["id"] for paper in selected}
        for future in concurrent.futures.as_completed(futures):
            try:
                print(future.result())
            except Exception as error:
                failed = True
                print(f"ERROR {futures[future]}: {error}", file=sys.stderr)
    return int(failed)


if __name__ == "__main__":
    sys.exit(main())
