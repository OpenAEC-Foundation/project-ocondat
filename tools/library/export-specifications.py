"""Takes the specification library of Open Requirements Studio out of its TOML files.

  python tools/library/export-specifications.py <bestek.toml> <bestekschrijver.toml> <target.json>

The texts are Open Requirements Studio's own: generic paragraphs per building
part, each with a description, materials, execution and delivery.
"""
import hashlib
import json
import sys
import tomllib

CONSULTED = "2026-12-21"


def main():
    clauses, provisions, target = sys.argv[1:]
    result = {"source": "Open Requirements Studio, bibliotheek bestek", "consulted": CONSULTED, "files": {}}
    for name, path in (("bestek", clauses), ("bestekschrijver", provisions)):
        with open(path, "rb") as handle:
            raw = handle.read()
        result["files"][name] = {"sha256": hashlib.sha256(raw.replace(b"\r\n", b"\n")).hexdigest(), "content": tomllib.loads(raw.decode("utf-8"))}
    with open(target, "w", encoding="utf-8", newline="\n") as handle:
        json.dump(result, handle, ensure_ascii=False, indent=1)
        handle.write("\n")


main()
