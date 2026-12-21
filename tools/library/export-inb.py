"""Reads the INB-Template spreadsheet and writes the parts the library uses as JSON.

    python tools/library/export-inb.py <INB-Template>/02_scripts/Base_Library.ods <out.json>

Needs pandas and odfpy. The JSON is the input of import-inb.mjs.
"""
import hashlib
import json
import math
import sys

import pandas as pd

SHEETS = ['materials', 'walls_single_layer', 'floors_single_layer', 'profiles_rect', 'profiles_round', 'IfcRebar']


def clean(value):
    if isinstance(value, float) and math.isnan(value):
        return None
    if hasattr(value, 'item'):
        return value.item()
    return value


def main(source, target):
    with open(source, 'rb') as handle:
        digest = hashlib.sha256(handle.read()).hexdigest()
    book = pd.read_excel(source, engine='odf', sheet_name=SHEETS)
    data = {name: [{k: clean(v) for k, v in row.items()} for row in frame.to_dict('records')] for name, frame in book.items()}
    with open(target, 'w', encoding='utf-8') as handle:
        json.dump({'source': 'Base_Library.ods', 'sha256': digest, 'sheets': data}, handle, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main(*sys.argv[1:3])
