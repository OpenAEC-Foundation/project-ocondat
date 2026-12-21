"""Takes Larssen and Hoesch sheet piles out of a manufacturer's handbook (PDF).

  python tools/library/export-terra-sheet-piles.py <handbook.pdf> [<target.json>]

The handbook tabulates every section and draws it as a small raster picture of
two piles in a wall: the steel as a dark band, the dimensions as thin lines.
A picture of some three millimetres per pixel does not show a thickness, so
only the centre line of the band is read from it. The outline of one pile is
that centre line, given the tabulated thickness of flange and web, and scaled
so that the pile is as wide and the wall as high as the table says. An outline
whose area is not that of the table is left out.
"""
import hashlib
import json
import math
import re
import sys

import pdfplumber

SOURCE = "terra infrastructure, Steel section and steel beams, Technical handbook: the tables and the section drawings"
URL = "https://agd-equipment.co.uk/images/pdf/2024_02_06_tD_Profiles_EN_oR.pdf"
# The day the handbook was downloaded.
CONSULTED = "2026-12-22"
TARGET = "tools/library/sources/terra-infrastructure/sheet-piles.json"

OVERVIEWS = {2: "U", 3: "U", 13: "Z"}
DETAILS = {"U": range(4, 12), "Z": range(14, 16)}
SERIES = {"U": "Larssen", "Z": "Hoesch"}
NAME = r"(tkL \S.*?|Hoesch \d+)"
# Steel is darker than this; the neighbouring piles and the dimension lines are lighter.
DARK = 110
# The share of the table's area that a traced outline may be off.
TOLERANCE = 0.08
# A dark run of this many pixels straight up is a dimension line.
UPRIGHT = 40
NEIGHBOURS = [(-1, -1), (0, -1), (1, -1), (-1, 0), (1, 0), (-1, 1), (0, 1), (1, 1)]


def number(text):
    return float(text.replace(",", ""))


def key(name):
    """The details write some names without the space of the overview."""
    return name.replace(" ", "")


def whole(value):
    return int(value) if value == int(value) else value


def overview(pdf):
    """The sections of the overview tables, by name."""
    found = {}
    for page, shape in OVERVIEWS.items():
        for line in pdf.pages[page - 1].extract_text().splitlines():
            match = re.match(rf"{NAME}((?: [\d.,]+){{12}})$", line)
            if not match:
                continue
            wel, wpl, mass, _single, inertia, flange, web, height, width = (number(v) for v in match.group(2).split()[:9])
            found[key(match.group(1))] = {
                "id": match.group(1), "manufacturer": "terra infrastructure", "series": SERIES[shape], "shape": shape,
                "widthMm": whole(width), "wallHeightMm": whole(height), "flangeMm": flange, "webMm": web,
                "massKgPerM2": mass, "iCm4PerM": whole(inertia), "welCm3PerM": whole(wel), "wplCm3PerM": whole(wpl),
            }
    return found


def details(page):
    """Per section on a page of details: the area per metre of wall, that of a single pile and where its rows start."""
    lines = [(round(line["top"]), line["text"]) for line in page.extract_text_lines()]
    found, name = [], None
    for top, line in lines:
        match = re.match(rf"{NAME}(?= per m wall|$)", line)
        if match:
            name = match.group(1)
            found.append({"id": name, "top": top})
        wall = re.search(r"per m wall [\d.,]+ [\d.,]+ ([\d.,]+)", line)
        single = re.search(r"per S [\d.,]+ [\d.,]+ ([\d.,]+)", line)
        if name and wall:
            found[-1]["areaCm2PerM"] = number(wall.group(1))
        if name and single:
            found[-1]["singleAreaCm2"] = number(single.group(1))
    return found


def steel(image):
    """
    The dark pixels of an embedded picture that hang together as the two piles.
    A dimension line that touches the steel is taken out first: it runs straight
    up for longer than any piece of a pile does.
    """
    width, height = image["srcsize"]
    data = image["stream"].get_data()
    if len(data) != width * height * 3:
        return set()
    dark = {(i % width, i // width) for i in range(width * height) if sum(data[3 * i:3 * i + 3]) < 3 * DARK}
    for x, y in sorted(dark):
        if (x, y - 1) in dark:
            continue
        run = 1
        while (x, y + run) in dark:
            run += 1
        if run >= UPRIGHT:
            # Where the line crosses a flange, the flange goes on to both sides.
            dark.difference_update([(x, y + k) for k in range(run) if not ((x - 2, y + k) in dark and (x + 2, y + k) in dark)])
    best = set()
    while dark:
        group, todo = set(), [dark.pop()]
        while todo:
            x, y = todo.pop()
            group.add((x, y))
            for dx, dy in NEIGHBOURS:
                if (x + dx, y + dy) in dark:
                    dark.discard((x + dx, y + dy))
                    todo.append((x + dx, y + dy))
        best = max(best, group, key=len)
    return best


def thin(pixels):
    """The band thinned to a line one pixel wide (Zhang and Suen)."""
    pixels = set(pixels)
    changed = True
    while changed:
        changed = False
        for step in (0, 1):
            gone = []
            for x, y in pixels:
                ring = [(x + dx, y + dy) in pixels for dx, dy in ((0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1))]
                turns = sum(1 for i in range(8) if not ring[i] and ring[(i + 1) % 8])
                if not 2 <= sum(ring) <= 6 or turns != 1:
                    continue
                n, e, s, w = ring[0], ring[2], ring[4], ring[6]
                if (step == 0 and not (n and e and s) and not (e and s and w)) or (step == 1 and not (n and e and w) and not (n and s and w)):
                    gone.append((x, y))
            pixels.difference_update(gone)
            changed = changed or bool(gone)
    return pixels


def spine(line):
    """The longest way along the thinned band, from the left end to the right end."""
    def walk(start):
        before, todo = {start: None}, [start]
        for x, y in todo:
            for dx, dy in NEIGHBOURS:
                if (x + dx, y + dy) in line and (x + dx, y + dy) not in before:
                    before[(x + dx, y + dy)] = (x, y)
                    todo.append((x + dx, y + dy))
        return todo[-1], before

    far, _ = walk(min(line))
    end, before = walk(far)
    path = [end]
    while before[path[-1]] is not None:
        path.append(before[path[-1]])
    return path if path[0][0] < path[-1][0] else path[::-1]


def simplify(points, tolerance):
    """The indices of the points that keep the line within the tolerance (Douglas and Peucker)."""
    keep, todo = {0, len(points) - 1}, [(0, len(points) - 1)]
    while todo:
        a, b = todo.pop()
        (ax, ay), (bx, by) = points[a], points[b]
        span = math.hypot(bx - ax, by - ay) or 1
        far, index = 0, None
        for i in range(a + 1, b):
            d = abs((bx - ax) * (points[i][1] - ay) - (by - ay) * (points[i][0] - ax)) / span
            if d > far:
                far, index = d, i
        if index is not None and far > tolerance:
            keep.add(index)
            todo += [(a, index), (index, b)]
    return sorted(keep)


def fit(points):
    """The straight line through the points: a point on it and its direction, pointing right."""
    n = len(points)
    cx, cy = sum(p[0] for p in points) / n, sum(p[1] for p in points) / n
    sxx = sum((p[0] - cx) ** 2 for p in points)
    syy = sum((p[1] - cy) ** 2 for p in points)
    sxy = sum((p[0] - cx) * (p[1] - cy) for p in points)
    angle = math.atan2(2 * sxy, sxx - syy) / 2
    return (cx, cy), (math.cos(angle), math.sin(angle))


def cross(one, other):
    """Where two lines meet."""
    (ax, ay), (ux, uy) = one
    (bx, by), (vx, vy) = other
    k = ((bx - ax) * vy - (by - ay) * vx) / (ux * vy - uy * vx)
    return (ax + k * ux, ay + k * uy)


def onto(line, point):
    (ax, ay), (ux, uy) = line
    k = (point[0] - ax) * ux + (point[1] - ay) * uy
    return (ax + k * ux, ay + k * uy)


def fill(path, band):
    """Per point of the path, how many pixels of the band lie nearest to it."""
    owner = {q: i for i, q in enumerate(path)}
    todo = list(path)
    for x, y in todo:
        for dx, dy in NEIGHBOURS:
            q = (x + dx, y + dy)
            if q in band and q not in owner:
                owner[q] = owner[(x, y)]
                todo.append(q)
    counts = [0] * len(path)
    for i in owner.values():
        counts[i] += 1
    return counts


def drawn(path, counts, a, b):
    """How thick the picture draws the path between two of its points, in pixels."""
    return sum(counts[a:b + 1]) / max(1, sum(math.dist(path[i], path[i + 1]) for i in range(a, b)))


def straights(path, counts, least):
    """The long straight runs of a path: first index, last index, fitted line, whether it lies flat and how thick it is drawn."""
    marks = simplify(path, 1.3)
    runs = []
    for a, b in zip(marks, marks[1:]):
        if math.dist(path[a], path[b]) < least:
            continue
        angle = math.degrees(math.atan2(path[b][1] - path[a][1], path[b][0] - path[a][0]))
        if runs and runs[-1][1] == a and abs(runs[-1][2] - angle) < 8:
            runs[-1] = (runs[-1][0], b, runs[-1][2])
        else:
            runs.append((a, b, angle))
    out = []
    for a, b, angle in runs:
        trim = max(2, (b - a) // 7)
        out.append({"from": a, "to": b, "line": fit(path[a + trim:b - trim + 1]), "flat": abs(angle) < 12, "drawn": drawn(path, counts, a + trim, b - trim)})
    return out


def hook(path, counts, beside, thickness, first):
    """
    An interlock as the drawing shows it, at the first or the last end of the
    path: the few points of its centre line, from the tip to where it leaves the
    straight piece beside it, and its thickness, which is that of that piece
    times how much thicker the picture draws the interlock.
    """
    (ax, ay), (ux, uy) = beside["line"]
    step, at, end = (-1, beside["from"], 0) if first else (1, beside["to"], len(path) - 1)
    while at != end and abs((path[at + step][0] - ax) * uy - (path[at + step][1] - ay) * ux) <= 1.5:
        at += step
    a, b = min(at, end), max(at, end)
    points = [path[a + k] for k in simplify(path[a:b + 1], 1.0)]
    joint = onto(beside["line"], path[at])
    points = points[:-1] + [joint] if first else [joint] + points[1:]
    return points, thickness * min(3, max(1, drawn(path, counts, a, b) / beside["drawn"]))


def centre_line_u(path, counts, runs, p):
    """
    The centre line of the left pile of a U wall, in mm, with the thickness of each piece.
    The pile is symmetric, so the half with the free interlock is drawn twice.
    The wall axis lies halfway between the flanges of the two piles.
    """
    kinds = "".join("f" if r["flat"] else "w" for r in runs)
    if not re.fullmatch("w+fww+fw+", kinds):
        return None, f"the band reads as {kinds or 'nothing'}, not as two piles of web, flange, web"
    # A web may read as two pieces where it bends into the interlock: the piece at the flange counts.
    one, two = kinds.index("f"), kinds.rindex("f")
    w1, f1, w2, w3, f2, w4 = (runs[i] for i in (one - 1, one, one + 1, two - 1, two, two + 1))
    p1, p2, p3, p4 = cross(w1["line"], f1["line"]), cross(f1["line"], w2["line"]), cross(w3["line"], f2["line"]), cross(f2["line"], w4["line"])
    middle, level = (p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2
    sx = p["widthMm"] / ((p3[0] + p4[0]) / 2 - middle)
    sy = (p["wallHeightMm"] - p["flangeMm"]) / abs((p3[1] + p4[1]) / 2 - level)
    lock, thick = hook(path, counts, w1, p["webMm"], True)
    half = [((x - middle) * sx, (level - y) * sy) for x, y in lock + [(p1[0], level)]]
    points = half + [(-x, y) for x, y in reversed(half)]
    widths = [thick] * (len(lock) - 1) + [p["webMm"], p["flangeMm"], p["webMm"]] + [thick] * (len(lock) - 1)
    return (points, widths, sx / sy), None


def centre_line_z(path, counts, runs, p):
    """
    The centre line of the left pile of a Z wall, in mm, with the thickness of each piece.
    The right pile is the left one upside down; its free interlock is the one
    with which the left pile ends in the middle of the drawing.
    """
    kinds = "".join("f" if r["flat"] else "w" for r in runs)
    if not re.fullmatch("fw+ff?w+f", kinds):
        return None, f"the band reads as {kinds or 'nothing'}, not as two piles of flange, web, flange"
    # A web may read as two pieces where a dimension crosses it: the piece at the flange counts.
    low, w1, far = runs[0], runs[1], runs[-1]
    top, other, w2 = runs[kinds.index("wf") + 1], runs[kinds.rindex("fw")], runs[-2]
    c1, c2, c3, c4 = cross(low["line"], w1["line"]), cross(runs[kinds.index("wf")]["line"], top["line"]), cross(other["line"], runs[kinds.rindex("fw") + 1]["line"]), cross(w2["line"], far["line"])
    pitch = ((c3[0] - c1[0]) + (c4[0] - c2[0])) / 2
    up, down = (c2[1] + c3[1]) / 2, (c1[1] + c4[1]) / 2
    sx = p["widthMm"] / pitch
    sy = (p["wallHeightMm"] - p["flangeMm"]) / (down - up)
    first, claw = hook(path, counts, low, p["flangeMm"], True)
    last, knob = hook(path, counts, far, p["flangeMm"], False)
    last = [(x - pitch, up + down - y) for x, y in last]
    if not c2[0] < last[0][0]:
        return None, "the upper flange has no length"
    px = first[:-1] + [(first[-1][0], down), (c1[0], down), (c2[0], up), (last[0][0], up)] + last[1:]
    points = [((x - c1[0]) * sx, (down - y) * sy) for x, y in px]
    widths = [claw] * (len(first) - 1) + [p["flangeMm"], p["webMm"], p["flangeMm"]] + [knob] * (len(last) - 1)
    return (points, widths, sx / sy), None


def thicken(points, widths):
    """The closed outline around a centre line whose pieces each have their own thickness."""
    def side(sign):
        out = []
        for i, (x, y) in enumerate(points):
            lines = []
            for j in (i - 1, i):
                if 0 <= j < len(points) - 1:
                    (ax, ay), (bx, by) = points[j], points[j + 1]
                    span = math.hypot(bx - ax, by - ay)
                    ux, uy = (bx - ax) / span, (by - ay) / span
                    half = sign * widths[j] / 2
                    lines.append(((x - uy * half, y + ux * half), (ux, uy)))
            if len(lines) == 2 and abs(lines[0][1][0] * lines[1][1][1] - lines[0][1][1] * lines[1][1][0]) > 0.2:
                qx, qy = cross(*lines)
                # A sharp bend would grow a long point.
                reach, limit = math.hypot(qx - x, qy - y), 1.5 * max(widths[max(i - 1, 0)], widths[min(i, len(widths) - 1)])
                out.append((x + (qx - x) * min(1, limit / reach), y + (qy - y) * min(1, limit / reach)))
            else:
                out.append((sum(q[0][0] for q in lines) / len(lines), sum(q[0][1] for q in lines) / len(lines)))
        return out

    return side(1) + side(-1)[::-1]


def area(loop):
    return sum(x * loop[(i + 1) % len(loop)][1] - loop[(i + 1) % len(loop)][0] * y for i, (x, y) in enumerate(loop)) / 2


def untangle(loop):
    """The outline without the small loops that a thick line leaves on the inside of a tight bend."""
    def turn(a, b, c):
        return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])

    loop = list(loop)
    while True:
        n = len(loop)
        found = None
        for i in range(n):
            for j in range(i + 2, n):
                if i == 0 and j == n - 1:
                    continue
                a, b, c, d = loop[i], loop[i + 1], loop[j], loop[(j + 1) % n]
                if turn(a, b, c) * turn(a, b, d) < 0 and turn(c, d, a) * turn(c, d, b) < 0:
                    found = found or (i, j, cross((a, (b[0] - a[0], b[1] - a[1])), (c, (d[0] - c[0], d[1] - c[1]))))
        if not found:
            return loop
        i, j, point = found
        loop = loop[:i + 1] + [point] + loop[j + 1:] if j - i < n - (j - i) else [point] + loop[i + 1:j + 1]


def trace(image, p):
    """The outline of one pile in mm, counter-clockwise and centred, or the reason there is none."""
    band = steel(image)
    if len(band) < 200:
        return None, "the drawing has no dark band"
    path = spine(thin(band))
    counts = fill(path, band)
    runs = straights(path, counts, image["srcsize"][0] / 26)
    made, why = (centre_line_u if p["shape"] == "U" else centre_line_z)(path, counts, runs, p)
    if not made:
        return None, why
    points, widths, skew = made
    if abs(skew - 1) > 0.06:
        return None, f"the drawing is not to scale: {skew:.2f} between width and height"
    loop = untangle(thicken(points, widths))
    if area(loop) < 0:
        loop.reverse()
    xs, ys = [q[0] for q in loop], [q[1] for q in loop]
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    # Where two pieces of a different thickness run on in one line, the corner is drawn twice.
    merged = []
    for x, y in loop:
        if merged and math.dist((x, y), merged[-1]) < 1:
            merged[-1] = ((x + merged[-1][0]) / 2, (y + merged[-1][1]) / 2)
        else:
            merged.append((x, y))
    loop = [[round(x - cx, 1), round(y - cy, 1)] for x, y in merged]
    ratio = area(loop) / (p["singleAreaCm2"] * 100)
    if abs(ratio - 1) > TOLERANCE:
        return None, f"the area is {ratio:.2f} times that of the table"
    return loop, None


def main():
    source = sys.argv[1]
    target = sys.argv[2] if len(sys.argv) > 2 else TARGET
    with open(source, "rb") as handle:
        digest = hashlib.sha256(handle.read()).hexdigest()
    pdf = pdfplumber.open(source)
    profiles = overview(pdf)
    outlines, left = {}, {}
    for shape, pages in DETAILS.items():
        for at in pages:
            page = pdf.pages[at - 1]
            rows = details(page)
            for i, row in enumerate(rows):
                p = profiles.get(key(row["id"]))
                # The handbook prints one section twice.
                if not p or p["shape"] != shape or "singleAreaCm2" not in row or "singleAreaCm2" in p:
                    continue
                p["areaCm2PerM"], p["singleAreaCm2"] = row["areaCm2PerM"], row["singleAreaCm2"]
                until = rows[i + 1]["top"] if i + 1 < len(rows) else page.height
                images = [m for m in page.images if row["top"] - 8 <= (m["top"] + m["bottom"]) / 2 < until - 8]
                if len(images) != 1:
                    left[p["id"]] = "no drawing of its own"
                    continue
                loop, why = trace(images[0], p)
                if loop:
                    outlines[p["id"]] = {"page": at, "outline": loop}
                else:
                    left[p["id"]] = why
    listed = [p for p in profiles.values() if "singleAreaCm2" in p]
    order = ["id", "manufacturer", "series", "shape", "widthMm", "wallHeightMm", "flangeMm", "webMm", "areaCm2PerM", "massKgPerM2", "iCm4PerM", "welCm3PerM", "wplCm3PerM", "singleAreaCm2"]
    result = {
        "source": SOURCE,
        "url": URL,
        "consulted": CONSULTED,
        "sha256": digest,
        "unit": "mm, centred on the outline of one pile, y up",
        "profiles": [{key: p[key] for key in order} for p in listed],
        "outlines": outlines,
        "leftOut": left,
    }
    with open(target, "w", encoding="utf-8", newline="\n") as handle:
        json.dump(result, handle, ensure_ascii=False)
        handle.write("\n")
    print(len(listed), "profiles,", len(outlines), "outlines")
    for name, why in left.items():
        print(f"left out: {name}: {why}")


if __name__ == "__main__":
    main()
