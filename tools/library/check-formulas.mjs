// Runs every calculation fragment of a formulas file through the calculation core
// of Open CalcSheet Studio and reports the lines that fail.
//   node tools/library/check-formulas.mjs <path to packages/core/dist/index.js> <formulas.json> [id]
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const [corePath, file, only] = process.argv.slice(2);
const { parse, evaluate } = await import(pathToFileURL(corePath).href);
const { formulas } = JSON.parse(readFileSync(file, 'utf8'));
let failed = 0;
for (const formula of formulas.filter((f) => !only || f.id === only)) {
  const scope = { CC: 2, K_FI: 1 };
  let lines;
  const flat = (list) => list.flatMap((line) => (Array.isArray(line.children) ? flat(line.children) : [line]));
  try { lines = flat(Array.from(evaluate(parse(formula.code), scope))); } catch (error) { lines = [{ name: '', result: `Error: ${error.message ?? error}` }]; }
  const errors = lines.filter((line) => /^Error/.test(String(line.result ?? ''))).map((line) => `${line.name ?? ''}: ${line.result}`);
  // A name the language cannot read makes its line disappear without an error.
  const written = formula.code.split('\n').filter((l) => /^[^'#@\s/][^=]*=/.test(l)).length;
  const read = lines.filter((line) => line.type === 'assignment').length;
  if (!/#if|#hide|#for|#repeat/.test(formula.code) && written !== read) errors.push(`${written - read} line(s) dropped: a name with * ' + or ∞ is not read`);
  for (const line of lines) if (/NaN|∞|Infinity/.test(String(line.result ?? ''))) errors.push(`${line.name}: outcome ${line.result}`);
  if (only) for (const line of lines) if (line.name) console.log(`${line.name} = ${line.result}`);
  if (errors.length) { failed += 1; console.log(`${formula.id}\n  ${errors.join('\n  ')}`); }
}
console.log(failed ? `${failed} fragments fail` : 'all fragments calculate');
process.exitCode = failed ? 1 : 0;
