// Makes the documents with drawing symbols, stamps, hatches and parametric
// drawing components, from the collections of Open PDF Studio and the symbols
// drawn here.
//   node tools/library/import-symbols.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize } from './src/ifcx.mjs';
import { arc, component, hatchMarks, inputsOf, settled, startOf } from './src/symbols.mjs';
import * as templates from './vendor/open-pdf-studio/templates.mjs';
import { OWN_SOURCE, templateOf } from './src/components.mjs';
import { SYMBOLS as FIRE_PLAN, wrap } from './sources/symbols/fire-plan.mjs';

const root = new URL('../../library/', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-22';
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
export const SOURCE = JSON.parse(read('./sources/open-pdf-studio/library.json'));
const T = ({ nl, en }) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const NOTE = 'Zelf getekend naar de betekenis van het teken. Controleer de norm voor je een tekening indient.';

/** Names of the symbols: collection, then id. */
export const NAMES = new Map();
{
  let set = '*';
  for (const line of read('./sources/symbols/names.txt').split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    const [id, nl, en] = line.split('|');
    if (en) NAMES.set(`${set}/${id}`, { nl, en }); else set = id;
  }
}
const nameOf = (set, id) => {
  const name = NAMES.get(`${set}/${id}`) ?? NAMES.get(`*/${id}`);
  if (!name) throw new Error(`${set}/${id} has no name in names.txt`);
  return name;
};

/* ---- SVG to marks ------------------------------------------------------ */

const NAMED = { black: '#000000', white: '#ffffff', none: null };
function colourOf(value) {
  if (value === undefined || value === 'none') return null;
  let hex = NAMED[value] ?? value;
  if (/^#[0-9a-f]{3}$/i.test(hex)) hex = `#${[...hex.slice(1)].map((c) => c + c).join('')}`;
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`unknown colour ${value}`);
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}
const then = ([a, b, c, d, e, f], [g, h, i, j, k, l]) => [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f];
function transformOf(text = '') {
  return [...text.matchAll(/(\w+)\(([^)]*)\)/g)].reduce((m, [, kind, list]) => {
    const v = list.trim().split(/[\s,]+/).map(Number);
    if (kind === 'translate') return then(m, [1, 0, 0, 1, v[0], v[1] ?? 0]);
    if (kind === 'scale') return then(m, [v[0], 0, 0, v[1] ?? v[0], 0, 0]);
    if (kind === 'rotate') {
      const [c, s] = [Math.cos((v[0] * Math.PI) / 180), Math.sin((v[0] * Math.PI) / 180)];
      const [x, y] = [v[1] ?? 0, v[2] ?? 0];
      return then(m, [c, s, -s, c, x - c * x + s * y, y - s * x - c * y]);
    }
    throw new Error(`unknown transform ${kind}`);
  }, [1, 0, 0, 1, 0, 0]);
}

/** The parts of an SVG path as points; curves become short lines. */
export function pathPoints(text) {
  const tokens = [...text.matchAll(/([a-z])|(-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?)/gi)].map((m) => m[1] ?? Number(m[2]));
  const parts = []; let part = null; let [x, y, i] = [0, 0, 0]; let command = ''; let control = null;
  const next = () => { const v = tokens[i]; i += 1; if (typeof v !== 'number') throw new Error(`number expected in path ${text}`); return v; };
  const curve = (points) => { // de Casteljau
    const from = [x, y];
    for (let k = 1; k <= 12; k += 1) {
      let own = [from, ...points];
      while (own.length > 1) own = own.slice(1).map(([a, b], n) => [own[n][0] + ((a - own[n][0]) * k) / 12, own[n][1] + ((b - own[n][1]) * k) / 12]);
      part.points.push(own[0]);
    }
    [x, y] = points.at(-1);
  };
  while (i < tokens.length) {
    if (typeof tokens[i] === 'string') { command = tokens[i]; i += 1; }
    const own = command === command.toLowerCase(); const kind = command.toUpperCase();
    const xy = () => { const [a, b] = [next(), next()]; return own ? [a + x, b + y] : [a, b]; };
    if (kind === 'M') { [x, y] = xy(); part = { points: [[x, y]], closed: false }; parts.push(part); command = own ? 'l' : 'L'; control = null; continue; }
    if (kind === 'Z') { part.closed = true; [x, y] = part.points[0]; part = { points: [[x, y]], closed: false, idle: true }; parts.push(part); control = null; continue; }
    delete part.idle;
    let kept = null;
    if (kind === 'L') { [x, y] = xy(); part.points.push([x, y]); }
    else if (kind === 'H') { x = next() + (own ? x : 0); part.points.push([x, y]); }
    else if (kind === 'V') { y = next() + (own ? y : 0); part.points.push([x, y]); }
    else if (kind === 'C') curve([xy(), xy(), xy()]);
    else if (kind === 'Q') { const c = xy(); kept = c; curve([c, xy()]); }
    else if (kind === 'T') { const c = control ? [2 * x - control[0], 2 * y - control[1]] : [x, y]; kept = c; curve([c, xy()]); }
    else if (kind === 'A') {
      let [rx, ry] = [Math.abs(next()), Math.abs(next())];
      const [turn, large, sweep] = [(next() * Math.PI) / 180, next(), next()];
      if (![0, 1].includes(large) || ![0, 1].includes(sweep)) throw new Error(`flags of an arc in ${text}`);
      const [u, v] = xy();
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const [p, q] = [(c * (x - u) + s * (y - v)) / 2, (-s * (x - u) + c * (y - v)) / 2];
      const grow = Math.sqrt((p / rx) ** 2 + (q / ry) ** 2);
      if (grow > 1) { rx *= grow; ry *= grow; }
      const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * q * q - ry * ry * p * p) / (rx * rx * q * q + ry * ry * p * p)));
      const [m, n] = [(k * rx * q) / ry, (-k * ry * p) / rx];
      const from = Math.atan2((q - n) / ry, (p - m) / rx);
      let angle = Math.atan2((-q - n) / ry, (-p - m) / rx) - from;
      if (sweep && angle < 0) angle += 2 * Math.PI;
      if (!sweep && angle > 0) angle -= 2 * Math.PI;
      part.points.push(...arc(c * m - s * n + (x + u) / 2, s * m + c * n + (y + v) / 2, rx, ry, from, angle, turn).slice(1));
      [x, y] = [u, v];
    } else throw new Error(`unknown path command ${command}`);
    control = kept;
  }
  return parts.filter((p) => !p.idle && p.points.length > 1).map(({ points, closed }) => ({ points, closed }));
}

const KNOWN = new Set(['viewBox', 'xmlns', 'fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'transform', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'd', 'points', 'font-size', 'font-weight', 'text-anchor']);
/** The simple SVG of the collections as a symbol. Anything unknown is an error, not a gap in the drawing. */
export function readSvg(svg) {
  const marks = []; let size = null;
  const stack = [{ style: { stroke: undefined, fill: '#000' }, matrix: [1, 0, 0, 1, 0, 0] }];
  const round = (v) => Math.round(v * 100) / 100 + 0;
  for (const [, end, tag, attributes, single, content] of svg.matchAll(/<(\/?)(\w+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>([^<]*)/g)) {
    if (end) { if (['svg', 'g'].includes(tag)) stack.pop(); continue; }
    const a = Object.fromEntries([...attributes.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
    for (const name of Object.keys(a)) if (!KNOWN.has(name)) throw new Error(`unknown attribute ${name}`);
    const up = stack.at(-1);
    const style = { ...up.style, ...Object.fromEntries(['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'font-size', 'font-weight', 'text-anchor'].filter((n) => a[n] !== undefined).map((n) => [n, a[n]])) };
    const matrix = then(up.matrix, transformOf(a.transform));
    if (tag === 'svg' || tag === 'g') { if (tag === 'svg') size = a.viewBox.split(/\s+/).slice(2).map(Number); if (!single) stack.push({ style, matrix }); continue; }
    const n = (name, or = 0) => (a[name] === undefined ? or : Number(a[name]));
    const at = ([x, y]) => [round(matrix[0] * x + matrix[2] * y + matrix[4]), round(matrix[1] * x + matrix[3] * y + matrix[5])];
    const grow = Math.sqrt(Math.abs(matrix[0] * matrix[3] - matrix[1] * matrix[2]));
    const [fill, stroke] = [colourOf(style.fill), colourOf(style.stroke)];
    const tint = (colour) => (colour.some(Boolean) ? { colour } : {});
    if (tag === 'text') {
      const text = content.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
      if (text) marks.push({ kind: 'text', text, at: at([n('x'), n('y')]), height: round(Number(style['font-size'] ?? 16) * grow), align: style['text-anchor'] ?? 'start', ...(style['font-weight'] === 'bold' ? { bold: true } : {}), ...tint(fill ?? [0, 0, 0]) });
      continue;
    }
    let parts;
    if (tag === 'line') parts = [{ points: [[n('x1'), n('y1')], [n('x2'), n('y2')]] }];
    else if (tag === 'circle' || tag === 'ellipse') parts = [{ points: arc(n('cx'), n('cy'), n('rx', n('r')), n('ry', n('r'))).slice(0, -1), closed: true }];
    else if (tag === 'rect') {
      const [x, y, w, h] = [n('x'), n('y'), n('width'), n('height')]; const r = Math.min(n('rx'), w / 2, h / 2);
      parts = [{ closed: true, points: r ? [[x + w - r, y + r, -1], [x + w - r, y + h - r, 0], [x + r, y + h - r, 1], [x + r, y + r, 2]].flatMap(([u, v, k]) => arc(u, v, r, r, (k * Math.PI) / 2, Math.PI / 2)) : [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }];
    } else if (tag === 'polyline' || tag === 'polygon') { const v = a.points.trim().split(/[\s,]+/).map(Number); parts = [{ points: v.flatMap((_, i) => (i % 2 ? [] : [[v[i], v[i + 1]]])), closed: tag === 'polygon' }]; } else if (tag === 'path') parts = pathPoints(a.d);
    else throw new Error(`unknown element ${tag}`);
    const placed = parts.map((p) => ({ ...p, points: p.points.map(at) }));
    const solid = placed.filter((p) => p.points.length > 2).map((p) => p.points);
    if (fill && solid.length && tag !== 'line') marks.push({ kind: 'area', loops: solid, ...tint(fill) });
    const dash = style['stroke-dasharray'] && style['stroke-dasharray'] !== 'none' ? { dash: style['stroke-dasharray'].split(/[\s,]+/).map((d) => round(Number(d) * grow)) } : {};
    if (stroke) for (const { points, closed } of placed) marks.push({ kind: 'line', points, ...(closed ? { closed: true } : {}), width: round(Number(style['stroke-width'] ?? 1) * grow), ...dash, ...tint(stroke) });
  }
  if (!size || !marks.length) throw new Error('empty symbol');
  return { size, marks };
}

/* ---- the sets ---------------------------------------------------------- */

const COUNTRY = { aisc: 'US', gost: 'RU', is: 'IN', jis: 'JP', ks: 'KR', uk: 'GB', gb: 'CN', din14034: 'DE', nen1414: 'NL', nfpa170: 'US' };
const countryOf = ({ id, scope }) => { if (scope !== 'national') return null; const head = id.split('-')[0]; return COUNTRY[head] ?? head.toUpperCase(); };
function groupOf(c) {
  if (c.stamps) return 'stamps';
  if (c.hatches) return 'hatches';
  if (c.steel) return 'steel';
  if (/fire/.test(c.id)) return 'fire';
  if (/wall-types/.test(c.id)) return 'walls';
  if (/electrical/.test(c.id)) return 'electrical';
  return { 'iso7010-safety': 'safety', 'common-hvac-symbols': 'hvac', 'iso10628-pid': 'process', 'common-north-arrows': 'north' }[c.id];
}

/** A stamp: its text in a frame of the same colour. */
function stamp({ text, color }) {
  const colour = colourOf(color); const height = 18;
  // Letters of other scripts are about as wide as they are high.
  const wide = [...text].reduce((n, c) => n + (/[\u3000-\u9fff\uac00-\ud7af]/.test(c) ? 1.05 : 0.74), 0) * height + 28;
  const [w, h] = [Math.round(wide), 40];
  const frame = (d, width) => ({ kind: 'line', closed: true, width, colour, points: [[d, d], [w - d, d], [w - d, h - d], [d, h - d]] });
  return { size: [w, h], marks: [frame(2, 3), { kind: 'text', text, at: [w / 2, h / 2], height, align: 'middle', middle: true, bold: true, colour }] };
}
/** A swatch of a hatch; its line families are kept with it. */
function hatch({ lineFamilies }) {
  const [w, h] = [96, 64]; const box = [[1, 1], [w - 1, 1], [w - 1, h - 1], [1, h - 1]];
  const families = lineFamilies.map((f) => ({ angle: f.angle, base: [f.originX, f.originY], offset: [f.deltaX, f.deltaY], ...(f.dashPattern ? { dashes: f.dashPattern.map(Math.abs) } : {}) }));
  return { size: [w, h], families, marks: [...(families.length ? hatchMarks(families, [box], { width: 0.7 }) : [{ kind: 'area', loops: [box] }]), { kind: 'line', points: box, closed: true, width: 1 }] };
}
const own = (c) => ({ ...c, symbols: Object.entries(c.symbols ?? {}).map(([id, svg]) => ({ id, names: nameOf(c.id, id), ...readSvg(svg) })) });
const opds = (use) => ({ name: SOURCE.source, url: SOURCE.url, consulted: SOURCE.consulted, use });

export const SETS = [
  {
    id: 'brandweer-aanvulling', name: { nl: 'Brandweer en ontruiming, aanvulling', en: 'Fire service and evacuation, additions' }, country: 'NL', group: 'fire', rank: 1,
    note: NOTE, sources: [{ name: 'OpenAEC, eigen tekenwerk', consulted: DATE, use: 'De symbolen' }],
    symbols: FIRE_PLAN.map(([id, nl, en, svg]) => ({ id, names: { nl, en }, ...readSvg(wrap(svg)) })),
  },
  ...SOURCE.collections.map((c) => {
    const { symbols } = own(c);
    return {
      id: c.id, name: c.name, standard: c.standard, country: countryOf(c), group: groupOf(c),
      note: c.stamps ? 'Tekst en kleur komen uit de bron; het kader is hier getekend.' : c.hatches ? 'Lijnen per hoek, met hun afstand en streep, in millimeters op papier.' : NOTE,
      sources: [opds(c.stamps ? 'De teksten en kleuren' : c.hatches ? 'De lijnen van de arceringen' : 'De tekeningen van de symbolen')],
      symbols: [
        ...symbols,
        ...(c.stamps ?? []).map((s) => ({ id: s.id, names: { nl: s.text, en: s.text }, ...stamp(s) })),
        ...(c.hatches ?? []).map((h) => ({ id: h.id, names: { nl: h.name.nl, en: h.name.en }, ...hatch(h) })),
      ],
    };
  }),
].map((s) => ({ ...s, rank: s.rank ?? (s.country === 'NL' ? 0 : s.country ? 3 : 2) }));

/* ---- components -------------------------------------------------------- */

const GROUPS = [
  ['bouwkundig', { nl: 'Bouwkundig', en: 'Architecture' }, ['door', 'window', 'kozijn', 'vliesgevel', 'stairs', 'wandarcering', 'stenenrij', 'ifc-space', 'room-tag']],
  ['tekenhulp', { nl: 'Stramien, peil en noordpijl', en: 'Grids, levels and north' }, ['stramien', 'peilmaat', 'north', 'gdt-kenmerkkader']],
  ['wapening', { nl: 'Wapening', en: 'Reinforcement' }, ['wapeningVerdeling', 'beugel', 'wapeningskorf', 'wapeningsstaaf', 'netwapening', 'wapeningsdetail', 'wapeningsnet', 'staaf-plattegrond', 'vloer-vorstrand']],
  ['profielen', { nl: 'Profielen en verbindingen', en: 'Sections and connections' }, ['staal-hea', 'staal-heb', 'staal-ipe', 'staal-unp', 'staal-koker', 'staal-hoeklijn', 'staal-buis', 'hout-balk', 'ronde-doorsnede', 'bout', 'anker', 'kopplaat', 'voetplaat']],
  ['vloeren', { nl: 'Vloeren', en: 'Floors' }, ['vloer-kanaalplaatvloer', 'vloer-isolatieplaatvloer', 'vloer-ps-isolatievloer', 'overspanningspijl-vloer']],
  ['fundering', { nl: 'Palen en sonderingen', en: 'Piles and soundings' }, ['paal-aanzicht-type-1', 'paal-aanzicht-type-2', 'paalpositie', 'paalpuntniveau', 'sondering']],
  ['schema', { nl: 'Opleggingen en belastingen', en: 'Supports and loads' }, ['staaf', 'knoop', 'oplegging', 'scharnier-verbinding', 'puntlast', 'verdeelde-last', 'q-last', 'moment', 'beddingsveren', 'windverband']],
  ['bouwplaats', { nl: 'Bouwplaats en parkeren', en: 'Building site and parking' }, ['bouwkraan', 'draaicirkel', 'bouwkeet', 'parkeervak']],
  ['sanitair', { nl: 'Sanitair en keuken', en: 'Sanitary and kitchen' }, ['wandcloset', 'staand-closet', 'fontein', 'hoekfontein', 'aanrecht', 'aanrecht-hoek', 'kookeiland']],
];
const ENGLISH = { 'vloer-kanaalplaatvloer': 'Hollow-core floor', 'vloer-isolatieplaatvloer': 'Insulated hollow-core floor', 'vloer-ps-isolatievloer': 'Floor with polystyrene infill', 'q-last': 'Distributed load (simple)' };
const DUTCH = { 'q-last': 'q-last (eenvoudig)', 'verdeelde-last': 'Verdeelde belasting', stramien: 'Stramienlijn', 'staal-koker': 'Koker' };
export const slug = (id) => id.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
const PATH = '/library/shared/symbols/tekencomponenten';
export const TEMPLATE_SOURCE = { source: 'Open PDF Studio', url: 'https://github.com/OpenAEC-Foundation/open-pdf-studio', commit: 'a0dddab4a', license: 'LGPL-3.0-or-later' };

function parameterOf(p) {
  const kind = { number: 'number', enum: 'choice', boolean: 'boolean', string: 'text', list: 'list' }[p.type];
  if (!kind) throw new Error(`unknown kind of parameter ${p.type}`);
  const given = kind === 'number' ? { number: p.default } : kind === 'boolean' ? { boolean: p.default } : { text: typeof p.default === 'string' ? p.default : JSON.stringify(p.default ?? '') };
  return {
    name: p.key, kind: kind === 'number' && p.unit === 'mm' ? 'length' : kind, unit: { '°': 'deg', mm: 'mm', pt: 'pt' }[p.unit] ?? '1', role: 'instance', default: given,
    ...(Number.isFinite(p.min) ? { minimum: p.min } : {}), ...(Number.isFinite(p.max) ? { maximum: p.max } : {}),
    ...(p.options ? { choices: p.options.map((o) => String(o.value)) } : {}),
    names: T({ nl: p.label, en: p.labelEn ?? p.label }),
  };
}
export async function components() {
  const all = templates.listTemplates();
  await templates.laadTemplateDataVoor(all.map((t) => ({ type: 'parametricSymbol', symbolId: t.id })));
  const placed = GROUPS.flatMap(([, , ids]) => ids);
  const lost = all.map((t) => t.id).filter((id) => !placed.includes(id));
  if (lost.length || placed.length !== all.length) throw new Error(`components without a group: ${lost.join(', ')}`);
  return GROUPS.flatMap(([group, , ids]) => ids.map((id) => {
    const template = templateOf(templates, id);
    const drawn = component(templates, template, startOf(templates, template));
    return { id: slug(id), template: id, own: !!template.draw, group, names: { nl: DUTCH[id] ?? template.name, en: ENGLISH[id] ?? template.nameEn }, ...drawn, parameters: inputsOf(templates, template).map(parameterOf) };
  }));
}

/* ---- documents --------------------------------------------------------- */

function documentOf({ id, name, standard, country, group, rank, note, sources, symbols, rights = 'own', groups }) {
  const path = `/library/shared/symbols/${id}`;
  if (new Set(symbols.map((s) => s.id)).size !== symbols.length) throw new Error(`${id}: two symbols have the same id`);
  return { file: `shared/symbols/${id}/symbols.ifcx`, text: serialize({
    header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }],
    schemas: {},
    data: [{
      path,
      children: Object.fromEntries(symbols.map((s) => [s.id, `${path}/${s.id}`])),
      attributes: {
        'openaec::label': name.nl,
        'openaec::library::names': T(name),
        'openaec::library::symbolset': { key: id, group, rank, license: 'CC-BY-4.0', ...(standard ? { standard } : {}), ...(country ? { country } : {}), ...(groups ? { groups } : {}) },
        'openaec::library::provenance': { source: sources[0].name, rights, sources, note },
      },
    }, ...symbols.map(({ id: key, names, size, marks, families, parameters, template, own, scale, group: part }) => ({
      path: `${path}/${key}`,
      attributes: {
        'openaec::label': names.nl,
        'openaec::library::names': T(names),
        'openaec::library::symbol': { key, set: id, ...(part ? { group: part } : {}), size, ...(!template && scale ? { scale } : {}), marks },
        ...(families ? { 'openaec::library::linehatch': { key, families } } : {}),
        ...(template ? { 'openaec::library::template': { id: template, ...(own ? OWN_SOURCE : TEMPLATE_SOURCE), ...(scale ? { scale } : {}) }, 'openaec::parametric::parameters': parameters } : {}),
      },
    }))],
  }) };
}
/** Drawings of the Ocondat collection, made of plain lines by convert-blocks.py. */
export const BLOCKS = JSON.parse(read('./sources/blocks/blocks.json'));
const LAST = '2026-12-23';
const blocks = [
  {
    id: 'tekenblokken', name: { nl: 'Tekenblokken', en: 'Drawing blocks' }, group: 'blocks', rank: 0, country: null, ...BLOCKS.tekenblokken,
    note: 'De maker heeft deze tekeningen vrijgegeven aan het publieke domein (CC0). Ze volgen Amerikaanse maten; die zijn omgerekend uit inches. Controleer de maat voor je er een ruimte op indeelt.',
    sources: [{ name: 'dxfBlocks, in de verzameling van Project Ocondat', consulted: LAST, use: 'De tekeningen' }],
  },
  {
    id: 'detailtekeningen', name: { nl: 'Detailtekeningen', en: 'Detail drawings' }, group: 'blocks', rank: 1, country: null, ...BLOCKS.detailtekeningen,
    note: 'Algemene doorsneden om een detail mee op te bouwen. De maten in de naam komen uit de verzameling; vraag de leverancier naar de maat die je bestelt.',
    sources: [{ name: 'Project Ocondat, tekeningenverzameling', consulted: LAST, use: 'De tekeningen' }],
  },
];
export const build = async () => [
  ...SETS.map(documentOf),
  ...blocks.map(documentOf),
  documentOf({
    id: 'tekencomponenten', name: { nl: 'Tekencomponenten', en: 'Drawing components' }, group: 'components', rank: 0, country: null,
    groups: GROUPS.map(([key, names]) => ({ key, names })),
    note: 'Een deel tekent de bibliotheek zelf, op schaal en met vaste pendiktes en letterhoogten. De andere komen uit Open PDF Studio; die code valt onder LGPL-3.0-or-later. De maten van voertuigen, kranen en keten zijn een voorbeeld.',
    sources: [{ name: TEMPLATE_SOURCE.source, url: TEMPLATE_SOURCE.url, consulted: DATE, use: 'De code en de invoer van de componenten die daar vandaan komen' }, { name: 'OpenAEC, eigen tekenwerk', consulted: DATE, use: 'De componenten die op schaal zijn getekend' }],
    symbols: await components(),
  }),
];

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-symbols.mjs')) {
  const made = await build();
  for (const { file, text } of made) {
    const url = new URL(file, root);
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, text);
  }
  console.log(`${made.length} sets, ${SETS.reduce((n, s) => n + s.symbols.length, 0)} symbols`);
}
