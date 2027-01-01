"""Takes the outlines of sheet piles out of a manufacturer's catalogue (PDF).

  python tools/library/export-sheet-piles.py <catalogue.pdf> <sheet-piles.json> <target.json> <first page>-<last page> ...

The catalogue draws every section to scale as a vector outline, two piles
side by side. The outline of one pile is taken; its scale follows from the
distance between the two piles, which is the width of one pile.
"""
import hashlib
import json
import re
import sys

import pdfplumber

SERIES = ("AZ", "AU", "PU", "GU")
CONSULTED = "2026-12-21"


def bezier(p0, p1, p2, p3, steps=6):
    for i in range(1, steps + 1):
        t = i / steps
        a, b, c, d = (1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3
        yield (a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1])


def outline(curve):
    """The path as straight pieces, in the points of the page with y up."""
    points = []
    for step in curve["path"]:
        if step[0] in ("m", "l"):
            points.append(tuple(step[1]))
        elif step[0] == "c":
            points.extend(bezier(points[-1], *step[1:4]))
    if len(points) > 1 and abs(points[0][0] - points[-1][0]) < 1e-6 and abs(points[0][1] - points[-1][1]) < 1e-6:
        points.pop()
    return points


def main():
    source, table, target, *ranges = sys.argv[1:]
    with open(table, encoding="utf-8") as handle:
        widths = {p["id"]: p["widthMm"] for p in json.load(handle)["profiles"]}
    with open(source, "rb") as handle:
        digest = hashlib.sha256(handle.read()).hexdigest()
    pdf = pdfplumber.open(source)
    found = {}
    for span in ranges:
        first, last = (int(v) for v in span.split("-"))
        for number in range(first, last + 1):
            page = pdf.pages[number - 1]
            words = page.extract_words()
            labels = []
            for i, word in enumerate(words[:-1]):
                nxt = words[i + 1]
                if word["text"] in SERIES and 20 < word["x0"] < 70 and abs(nxt["top"] - word["top"]) < 2:
                    labels.append((word["top"], f'{word["text"]} {nxt["text"]}'))
            labels.sort()
            piles = {}
            for curve in page.curves:
                if len(curve.get("pts", [])) >= 40 and curve["x0"] < 240:
                    piles[(round(curve["x0"], 1), round(curve["top"], 1), round(curve["x1"], 1), round(curve["bottom"], 1))] = curve
            for i, (top, name) in enumerate(labels):
                until = labels[i + 1][0] if i + 1 < len(labels) else page.height
                mine = sorted((c for c in piles.values() if top - 3 <= c["top"] < until - 3), key=lambda c: c["x0"])
                pair = None
                for a in mine:
                    for b in mine:
                        width = a["x1"] - a["x0"]
                        if b is not a and abs((b["x1"] - b["x0"]) - width) < 1.0 and 0.6 * width < b["x0"] - a["x0"] < 1.2 * width and abs(b["top"] - a["top"]) < width:
                            pair = pair or (a, b)
                if not pair or name not in widths or not widths[name]:
                    continue
                scale = widths[name] / (pair[1]["x0"] - pair[0]["x0"])
                points = outline(pair[0])
                xs, ys = [p[0] for p in points], [p[1] for p in points]
                cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
                found[name] = {"page": number, "outline": [[round((x - cx) * scale, 1), round((y - cy) * scale, 1)] for x, y in points]}
    result = {
        "source": "ArcelorMittal Sheet Piling, General Catalogue 2027: the section drawings",
        "url": "https://sheetpiling.arcelormittal.com/sites/default/files/2026-08/AMCRPS-General-Catalogue-EN-2027-web.pdf",
        "consulted": CONSULTED,
        "sha256": digest,
        "unit": "mm, centred on the outline of one pile, y up",
        "outlines": found,
    }
    with open(target, "w", encoding="utf-8", newline="\n") as handle:
        json.dump(result, handle, ensure_ascii=False)
        handle.write("\n")
    print(len(found), "outlines")


main()
