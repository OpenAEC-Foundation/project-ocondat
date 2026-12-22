# Drawing components of Open PDF Studio

`templates.mjs` holds the parametric drawing components of
[Open PDF Studio](https://github.com/OpenAEC-Foundation/open-pdf-studio), commit
`a0dddab4a`, bundled without changes from `open-pdf-studio/js/symbols`. The code is
licensed LGPL-3.0-or-later, see `LICENSE.md`.

To renew it, bundle this entry in a checkout of that repository and copy the result:

```js
export { listTemplates, getTemplate, defaultParams, laadTemplateDataVoor } from './js/symbols/registry.js';
export { verdeelGelijk, wisselPaneel } from './js/gevelelement/indeling.js';
export { stijlTypenVoor, paneelTypenVoor } from './js/gevelelement/catalogus.js';
```

```
esbuild entry.js --bundle --format=esm --charset=utf8 --legal-comments=none --outfile=templates.mjs
```

Then run `node tools/library/import-symbols.mjs`.
