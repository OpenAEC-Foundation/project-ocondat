"""Writes site/dwg-notices.txt: the software inside dwg.wasm with its licences. Run from tools/library/dwg."""
import json, subprocess
from pathlib import Path

meta = json.loads(subprocess.run(['cargo', 'metadata', '--format-version', '1', '--locked', '--filter-platform', 'wasm32-unknown-unknown'], capture_output=True, check=True, encoding='utf8').stdout)
used = {node['id'] for node in meta['resolve']['nodes']}
packages = sorted((p for p in meta['packages'] if p['id'] in used and p['source']), key=lambda p: p['name'])
texts = {}
for package in packages:
    folder = Path(package['manifest_path']).parent
    for file in sorted(folder.iterdir()):
        name = file.name.upper()
        # Where a choice is given, the shortest licence is the one we use.
        if file.is_file() and (name.startswith(('LICENSE', 'LICENCE', 'COPYING', 'COPYRIGHT', 'THIRD_PARTY'))) and 'APACHE' not in name and 'UNLICENSE' not in name:
            texts.setdefault(file.read_text('utf8', 'replace').replace('\r\n', '\n').strip(), []).append(f"{package['name']} {package['version']}")
lines = ['dwg.wasm writes the DWG files of the OpenAEC Library.',
         'Its source is in tools/library/dwg of https://github.com/OpenAEC-Foundation/project-ocondat, under MPL-2.0.',
         'It is built from these packages, unchanged; the source of each is at the address given.', '']
lines += [f"{p['name']} {p['version']}, {p['license']}, {p['repository']}" for p in packages]
for text, names in texts.items():
    lines += ['', '-' * 80, ', '.join(names), '', text]
Path(__file__).parent.parent.joinpath('site', 'dwg-notices.txt').write_text('\n'.join(lines) + '\n', 'utf8', newline='\n')
