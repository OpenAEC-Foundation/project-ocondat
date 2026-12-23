"""Turns the drawings named in sources/blocks/names.txt into plain lines.

Writes sources/blocks/blocks.json: every drawing on paper in millimetres, at
the scale that is given with it. Text in a drawing is left out.
    python -I tools/library/convert-blocks.py      (needs ezdxf)
"""
import glob
import json
import os
import re

import ezdxf
from ezdxf import path as paths
from ezdxf.disassemble import recursive_decompose

HERE = os.path.dirname(os.path.abspath(__file__))
DXF = os.path.join(HERE, '..', '..', 'DXF Library')
FOLDERS = {'tekenblokken': 'components/Community/dxfBlocks', 'detailtekeningen': 'Componenten'}
UNIT = {'tekenblokken': 25.4, 'detailtekeningen': 1}  # the first set is drawn in inches
SCALES = [1, 2, 5, 10, 20, 50, 100, 200]
PAPER = 90
CURVES = ('LWPOLYLINE', 'POLYLINE', 'ARC', 'CIRCLE', 'ELLIPSE', 'SPLINE', 'LINE')


def read(file, unit):
    """The lines and the filled areas of a drawing in real millimetres."""
    entities = [e for e in recursive_decompose(ezdxf.readfile(file).modelspace()) if e.dxftype() in CURVES or e.dxftype() == 'HATCH' and e.dxf.solid_fill]
    made = [[p for p in ([paths.make_path(e)] if e.dxftype() != 'HATCH' else paths.from_hatch(e))] for e in entities]
    ends = [v for group in made for p in group for v in p.control_vertices()]
    reach = max(max(v.x for v in ends) - min(v.x for v in ends), max(v.y for v in ends) - min(v.y for v in ends))
    flat = lambda p: [(v.x * unit, v.y * unit) for v in p.flattening(reach / 1500, 4 if reach else 1)] if p.has_curves else [(v.x * unit, v.y * unit) for v in p.control_vertices()]
    lines, areas = [], []
    for e, group in zip(entities, made):
        if e.dxftype() == 'HATCH':
            areas.append([flat(p) for p in group])
        else:
            lines += [flat(p) for p in group]
    return lines, areas


def straight(points):
    """Without the points that lie on the line between their neighbours."""
    kept = []
    for p in points:
        if kept and p == kept[-1]:
            continue
        while len(kept) > 1:
            (a, b), (c, d) = kept[-2:]
            if abs((c - a) * (p[1] - b) - (d - b) * (p[0] - a)) > 0.004 * max(abs(p[0] - a), abs(p[1] - b)) or (c - a) * (p[0] - c) + (d - b) * (p[1] - d) < 0:
                break
            kept.pop()
        kept.append(p)
    return kept


def chained(lines):
    """Lines that meet end to end, and nowhere with a third, as one line."""
    lines = [line for line in lines if len(line) > 1]
    at = {}
    for i, line in enumerate(lines):
        for end in {line[0], line[-1]}:
            at.setdefault(end, []).append(i)
    used, made = set(), []
    for i in range(len(lines)):
        if i in used:
            continue
        used.add(i)
        chain = list(lines[i])
        for _ in range(2):
            while chain[0] != chain[-1]:
                near = [k for k in at[chain[-1]] if k not in used]
                if len(at[chain[-1]]) != 2 or not near:
                    break
                used.add(near[0])
                more = lines[near[0]]
                chain += (more if more[0] == chain[-1] else more[::-1])[1:]
            chain.reverse()
        made.append(chain)
    return made


def drawing(file, unit):
    lines, areas = read(file, unit)
    everything = [p for line in lines for p in line] + [p for area in areas for loop in area for p in loop]
    x0, y1 = min(p[0] for p in everything), max(p[1] for p in everything)
    real = [max(p[0] for p in everything) - x0, y1 - min(p[1] for p in everything)]
    scale = next((s for s in SCALES if max(real) / s <= PAPER), SCALES[-1])
    put = lambda points: [(round((x - x0) / scale + 0.5, 2) + 0.0, round((y1 - y) / scale + 0.5, 2) + 0.0) for x, y in points]
    marks = [{'kind': 'area', 'loops': [loop for loop in (straight(put(own)) for own in area) if len(loop) > 2], 'colour': [205, 205, 210]} for area in areas]
    marks = [m for m in marks if m['loops']]
    seen = set()
    for line in chained([straight(put(line)) for line in lines]):
        line = straight(line)
        key = tuple(min(line, line[::-1]))
        if len(line) < 2 or key in seen:
            continue
        seen.add(key)
        closed = line[0] == line[-1] and len(line) > 3
        marks.append({'kind': 'line', 'points': line[:-1] if closed else line, 'closed': closed, 'width': 0.25})
    return {'size': [round(v / scale + 1, 2) for v in real], 'scale': scale, 'marks': marks}


def main():
    sets, now, files = {}, None, {}
    for row in open(os.path.join(HERE, 'sources', 'blocks', 'names.txt'), encoding='utf8').read().splitlines()[1:]:
        if row.startswith('@'):
            _, key, folder = row.split()
            now = sets.setdefault(key, {'groups': [], 'symbols': []})
            files = {os.path.basename(f)[:-4].lower(): f for f in glob.glob(os.path.join(DXF, FOLDERS[key], folder, '**', '*.dxf'), recursive=True)}
        elif row.startswith('='):
            group, nl, en = [v.strip() for v in row[1:].split('|')]
            now['groups'].append({'key': group, 'names': {'nl': nl, 'en': en}})
        else:
            name, nl, en = [v.strip() for v in row.split('|')]
            slug = re.sub(r'[^a-z0-9]+', '-', nl.lower().replace('ë', 'e')).strip('-')
            now['symbols'].append({'id': slug, 'group': now['groups'][-1]['key'], 'names': {'nl': nl, 'en': en}, **drawing(files[name.lower()], UNIT[key])})
    with open(os.path.join(HERE, 'sources', 'blocks', 'blocks.json'), 'w', encoding='utf8', newline='\n') as out:
        out.write('{\n' + ',\n'.join(f' {json.dumps(k)}: {{"groups": {json.dumps(s["groups"], ensure_ascii=False)}, "symbols": [\n  ' + ',\n  '.join(json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in s['symbols']) + '\n ]}' for k, s in sets.items()) + '\n}\n')
    for key, s in sets.items():
        print(key, len(s['symbols']), 'drawings', sum(len(m.get('points', [])) + sum(map(len, m.get('loops', []))) for x in s['symbols'] for m in x['marks']), 'points')


main()
