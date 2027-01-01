// Takes the formula library out of Open CalcSheet Studio.
//   node tools/library/export-formulas.mjs <path to formules.ts> tools/library/sources/open-calcsheet-studio/formulas.json
// The formulas are Open CalcSheet Studio's own calculation fragments; each
// names the clause of the standard it follows.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const [source, target] = process.argv.slice(2);
const { FORMULES, FORMULE_GROEPEN } = await import(pathToFileURL(source).href);
writeFileSync(target, `${JSON.stringify({
  source: 'Open CalcSheet Studio, formulebibliotheek',
  url: 'https://github.com/OpenAEC-Foundation/Open-CalcSheet-Studio',
  consulted: '2026-12-21',
  sha256: createHash('sha256').update(readFileSync(source, 'utf8').replace(/\r\n/g, '\n')).digest('hex'),
  groups: FORMULE_GROEPEN,
  formulas: FORMULES.map(({ id, groep, naam, bron, uitleg, code, codeEn }) => ({ id, groep, naam, bron, uitleg, code, ...(codeEn ? { codeEn } : {}) })),
}, null, 1)}\n`);
console.log(`${FORMULES.length} formulas in ${FORMULE_GROEPEN.length} groups`);
