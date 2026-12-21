// Typesets every calculation fragment: per line the formula in TeX and its outcome
// with the example values. Uses the calculation core of Open CalcSheet Studio.
//   node tools/library/typeset-formulas.mjs <path to packages/core/dist/index.js>
// Writes tools/library/sources/formulas-typeset.json; run it after formulas change.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const root = new URL('./sources/', import.meta.url);
const { parse, evaluate, exprToLatex, nameToLatex } = await import(pathToFileURL(process.argv[2]).href);
const read = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8')).formulas;
const formulas = [
  ...read('open-calcsheet-studio/formulas.json'),
  ...readdirSync(new URL('normen/', root)).filter((f) => f.endsWith('.json')).sort().flatMap((f) => read(`normen/${f}`)),
];
const tex = (make, fallback) => { try { return make(); } catch { return `\\text{${fallback.replace(/[\\{}$&#^_%~]/g, ' ')}}`; } };

const typeset = {};
for (const formula of formulas) {
  const lines = [];
  const names = new Set();
  let outcomes;
  try { outcomes = Array.from(evaluate(parse(formula.code), { CC: 2, K_FI: 1 })); } catch { outcomes = []; }
  const flat = (list) => list.flatMap((line) => (Array.isArray(line.children) ? flat(line.children) : [line]));
  for (const line of flat(outcomes)) {
    if (line.type === 'text') {
      const text = String(line.text ?? '').replace(/<[^>]*>/g, '').trim();
      const last = lines.at(-1);
      if (line.inline && last && last.kind !== 'text') last.note = text.replace(/^,\s*/, '');
      else if (text) lines.push({ kind: 'text', text });
    } else if (line.type === 'assignment' && line.name) {
      const failed = /^Error/.test(String(line.result ?? ''));
      // An input is a plain value: it uses no name set earlier and calls no function.
      const words = String(line.expression).match(/[A-Za-zα-ωΑ-Ω_][\wα-ωΑ-Ω,]*/g) ?? [];
      const input = !line.substitution && !failed && !words.some((w) => names.has(w)) && !/[A-Za-z]\s*\(/.test(String(line.expression));
      names.add(line.name);
      lines.push({
        kind: input ? 'input' : 'formula',
        symbol: line.name,
        name: tex(() => nameToLatex(line.name), line.name),
        ...(input ? {} : { expression: tex(() => exprToLatex(String(line.expression)), String(line.expression)) }),
        ...(failed ? {} : { result: String(line.result).replace(/ \/ /g, '/').replace(/\^(\d)/g, (_, d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]) }),
      });
    }
  }
  typeset[formula.id] = lines;
}
writeFileSync(new URL('formulas-typeset.json', root), `${JSON.stringify(typeset, null, 1)}\n`);
console.log(`${Object.keys(typeset).length} fragments typeset`);
