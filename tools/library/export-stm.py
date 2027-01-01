"""Takes the dimensions out of a supplier's tables of integrated floor beams.

  python tools/library/export-stm.py <thq.xlsx> <sfb.xlsx> <ifb.xlsx> tools/library/sources/stm/hat-beams.json

Only the dimensions and the mass per metre are kept; the mass serves as a check
on how the dimensions are read. Capacities and section properties stay behind.
"""
import hashlib
import json
import sys

import openpyxl

# The day the tables were downloaded.
CONSULTED = "2026-12-21"

COLUMNS = {
    "thq": ["h", "tw", "bo", "to", "bu", "tu", "G"],
    "sfb": ["h", "profiel", "bu", "tu", "G"],
    "ifb": ["h", "bo", "bu", "tu", "halfprofiel", "G"],
}


def rows(path, wanted):
    sheet = openpyxl.load_workbook(path, data_only=True).worksheets[0]
    table = list(sheet.iter_rows(values_only=True))
    names = [str(c).strip() if c is not None else "" for c in table[0]]
    index = [names.index(name) for name in wanted]
    out = []
    for row in table[2:]:
        values = [row[i] for i in index]
        if all(v is not None for v in values):
            out.append(dict(zip(wanted, values)))
    return out


def main():
    *files, target = sys.argv[1:]
    result = {
        "source": "STM Steel, tables of integrated floor beams (THQ, SFB, IFB)",
        "url": "https://www.stmgroup.nl/hoedliggers",
        "consulted": CONSULTED,
        "files": {},
    }
    for kind, path in zip(COLUMNS, files):
        with open(path, "rb") as handle:
            digest = hashlib.sha256(handle.read()).hexdigest()
        result["files"][kind] = {"sha256": digest, "rows": rows(path, COLUMNS[kind])}
    with open(target, "w", encoding="utf-8", newline="\n") as handle:
        json.dump(result, handle, ensure_ascii=False, indent=1)
        handle.write("\n")


main()
