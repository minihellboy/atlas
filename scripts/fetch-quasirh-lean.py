#!/usr/bin/env python3
"""Fetch or verify the pinned quasi-RH Lean source snapshot; no Lean build."""
import argparse
import concurrent.futures
import hashlib
import json
from pathlib import Path
import sys
import urllib.request

ROOT = Path(__file__).resolve().parent.parent / "research/papers/quasirh-lean"
COMMIT = "4eaee87548250b2682affda7d05d947c05554bae"
SUBTREE = "lean/OAI/NumberTheory/DirichletL/"
TREE = "1e340710a6e6220842ad878bb89a1de4b1989af4"
TREE_INDEX_SHA256 = "ef56fcd67a8ff00753e46cb28f9d4670d2913fe083000a316499b5df27720887"
BASE = f"https://raw.githubusercontent.com/openai/math/{COMMIT}/"
MATHLIB = "https://raw.githubusercontent.com/leanprover-community/mathlib4/d13f23b723b8a846827a245b89c10fc7d3f11612/"

# Auxiliary files are pinned by SHA-256; the large subtree uses Git blob hashes.
EXTRAS = {
    "lean/ComparatorChallenges/DirichletSevenEighths.lean": "8fb13ad977bca104591fcbc6ef01a58496e7385053c9b1445f95749afc0eff54",
    "lean/ComparatorChallenges/DirichletSevenEighths.json": "cfc8d85d49ec5f180e75990d95c59c45f9bd5b9f453a101308870b9c4df9e1d9",
    "lean/ComparatorChallenges/HeckeSevenEighths.lean": "cb5e404fa65a502c0a9006b9ad45c28914feb79e4b7b1ffcf05e4af82ed0cfc2",
    "lean/ComparatorChallenges/HeckeSevenEighths.json": "04eb947847df3c1717bdb660f70a74600d0991490bb67d52cbcf0b3186e0bd5e",
    "lean/ComparatorChallenges/SiegelZeros.lean": "bedaac0248a641910f79a380d9702d82c6bfbbfd3760a69d27c72c5d8fb136ce",
    "lean/ComparatorChallenges/SiegelZeros.json": "620696740156c4503f27ac17760adf1b638f621ad81ab4cde7a0f8df32c4b643",
    "lean/ComparatorChallenges/QuasiRiemannHypothesis.lean": "065f8c9a01d28db78c8b1bfc5083b535082a2d2aac2230d563f98b8caa812cc5",
    "lean/ComparatorChallenges/QuasiRiemannHypothesis.json": "46ebb7edc11f69536210f502b4bcbd36bbaf3f0872c16748b6c8ce43991bf320",
    "lean/ComparatorChallenges/README.md": "051459a45da1bedd1c0a6585a5b5e5425c7c40a369f2922d7b519e2fd02333b0",
    "lean/docs/003.md": "41e52ed718260e6feb1db218f8e97287e703cb63c6f16e6c36f5563e6e2395ce",
    "lean/LICENSE": "c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4",
    "lean/README.md": "292ff9d539f494158dfbf68d989ba85a82782a4343b2fe43088f8fa62525bf1b",
    "lean/lakefile.lean": "fc590a5d14923f79e71ea80e29efd42950bb3ec051481b5209157f0a01f63de1",
    "lean/lake-manifest.json": "cf6105a25d9dca2f166b241d9191bd12c7e13305890dc9c4d0952351cccc0794",
    "lean/lean-toolchain": "d5edba4e4b8faad9c1baeadb265716d20d03be4d1a2647dc5e35b0c0325bea7b",
    "mathlib/Mathlib/NumberTheory/LSeries/RiemannZeta.lean": "8d24b729a30f1fef0820f0f7c9cdbb5910df30dfac2c597eb666794bead08b1c",
    "mathlib/Mathlib/NumberTheory/LSeries/Nonvanishing.lean": "d2bf62eb15f698613100bb63ba8ec2b65f78c294a070c501c299b5eb3ff2b230",
}


def download(url):
    request = urllib.request.Request(url, headers={"User-Agent": "Quaternions-research/1.0"})
    with urllib.request.urlopen(request, timeout=60) as response:
        return response.read()


def write_atomic(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    partial = path.with_name(path.name + ".part")
    partial.write_bytes(data)
    partial.replace(path)


def tree_entries(data):
    tree = json.loads(data)
    if tree.get("sha") != TREE or tree.get("truncated") is not False:
        raise ValueError("wrong or incomplete Git tree")
    entries = [{k: row[k] for k in ("path", "mode", "type", "sha", "size") if k in row}
               for row in tree["tree"]]
    canonical = json.dumps(sorted(entries, key=lambda row: row["path"]),
                           sort_keys=True, separators=(",", ":")).encode()
    if hashlib.sha256(canonical).hexdigest() != TREE_INDEX_SHA256:
        raise ValueError("tree index differs from the reviewed snapshot")
    return entries


def specifications(verify_only):
    path = ROOT / "dirichlet-tree.json"
    try:
        entries = tree_entries(path.read_bytes())
    except (OSError, ValueError, KeyError):
        if verify_only:
            raise ValueError("missing or invalid cached tree index; run without --verify-only")
        data = download(f"https://api.github.com/repos/openai/math/git/trees/{TREE}?recursive=1")
        entries = tree_entries(data)
        write_atomic(path, data)
    files = [{"path": SUBTREE + e["path"], "url": BASE + SUBTREE + e["path"],
              "git_blob": e["sha"]} for e in entries if e["type"] == "blob"]
    for name, checksum in EXTRAS.items():
        url = MATHLIB + name.removeprefix("mathlib/") if name.startswith("mathlib/") else BASE + name
        files.append({"path": name, "url": url, "sha256": checksum})
    return files


def matches(data, spec):
    if "git_blob" in spec:
        header = b"blob " + str(len(data)).encode() + b"\0"
        return hashlib.sha1(header + data).hexdigest() == spec["git_blob"]
    return hashlib.sha256(data).hexdigest() == spec["sha256"]


def fetch(spec, verify_only):
    path = ROOT / spec["path"]
    data = path.read_bytes() if path.exists() else None
    cached = data is not None and matches(data, spec)
    if not cached:
        if verify_only:
            raise ValueError(f"missing or invalid cache: {spec['path']}")
        data = download(spec["url"])
        if not matches(data, spec):
            raise ValueError(f"upstream checksum mismatch: {spec['path']}")
        write_atomic(path, data)
    return {**spec, "sha256": hashlib.sha256(data).hexdigest(), "bytes": len(data)}, cached


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify-only", action="store_true", help="read-only cached verification; never access the network")
    args = parser.parse_args()
    try:
        files = specifications(args.verify_only)
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            results = list(pool.map(lambda spec: fetch(spec, args.verify_only), files))
        if not args.verify_only:
            manifest = {"repository": "openai/math", "commit": COMMIT, "subtree_git_tree": TREE,
                        "scope": "DirichletL sources and audit references; not a full build tree",
                        "compiled": False, "comparator_run": False,
                        "files": [record for record, _ in results]}
            write_atomic(ROOT / "manifest.json", (json.dumps(manifest, indent=2) + "\n").encode())
        cached = sum(cached for _, cached in results)
        print(f"Verified {len(results):,} files: {cached:,} cached, {len(results) - cached:,} fetched. No Lean build.")
        return 0
    except Exception as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
