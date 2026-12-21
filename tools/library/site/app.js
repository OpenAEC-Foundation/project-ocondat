// Library page: overview and one page per component. Text from the library only
// enters the page as text, never as HTML.
import { readFamily, resolve } from './core/engine.js';
import { priceAssembly, readCosts } from './core/cost.js';
import { drawing } from './drawing.js';
import { viewer } from './viewer.js';

const API = 'api/v1/';
const COUNTRY = 'NL';
const CATEGORIES = { profiles: 'Profielen', windows: 'Kozijnen' };
const UNITS = { mm2: 'mm²', m2: 'm²', 'kg/m3': 'kg/m³', 1: '' };
const STATUS = { verified: 'geverifieerd', unverified: 'niet geverifieerd', example: 'voorbeeld' };
const app = document.getElementById('app');

const number = (value, digits = 2) => new Intl.NumberFormat('nl-NL', { maximumFractionDigits: digits }).format(value);
const money = (value, currency) => new Intl.NumberFormat('nl-NL', { style: 'currency', currency }).format(value);
const dutch = (texts) => (Array.isArray(texts) ? texts.find((t) => t.language === 'nl')?.text : texts?.nl) ?? '';
const unitOf = (parameter) => UNITS[parameter.unit] ?? parameter.unit;

function el(tag, attributes = {}, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (name.startsWith('on')) element.addEventListener(name.slice(2), value);
    else if (name in element && typeof value !== 'string') element[name] = value;
    else element.setAttribute(name, value);
  }
  element.append(...children.filter((child) => child !== null && child !== undefined));
  return element;
}
/** Symbol such as t_w: the part after the underscore is a subscript. */
const symbolOf = (symbol) => {
  const [base, sub] = symbol.split('_');
  return el('var', {}, base, sub ? el('sub', {}, sub) : null);
};
/** "Hoogte (h)": the name, followed by the symbol when there is one. */
const labelOf = (parameter) => [dutch(parameter.names), ...(parameter.symbol ? [' (', symbolOf(parameter.symbol), ')'] : [])];
const plainLabel = (parameter) => `${dutch(parameter.names)}${parameter.symbol ? ` (${parameter.symbol.replace('_', '')})` : ''}`;
const squash = (text) => text.toLowerCase().replace(/\s+/g, '');
const link = (uri, text) => (/^https:\/\//.test(uri ?? '') ? el('a', { href: uri }, text) : text);

const cache = new Map();
function load(path) {
  if (!cache.has(path)) {
    cache.set(path, fetch(path).then((response) => {
      if (!response.ok) throw new Error(`${path}: ${response.status}`);
      return response.json();
    }).catch((error) => { cache.delete(path); throw error; }));
  }
  return cache.get(path);
}
const loadFamily = async (item) => readFamily(await load(API + item.files.family.url));
async function loadMaterials(list) {
  const { data } = await load(API + list.materials.url);
  return new Map(data.map((n) => n.attributes['openaec::library::material']).map((m) => [m.id, m]));
}

async function overview(list) {
  const search = el('input', { type: 'search', autocomplete: 'off' });
  const kinds = [...new Set(list.families.map((f) => f.category))];
  const kind = el('select', {}, el('option', { value: '' }, 'Alles'), ...kinds.map((k) => el('option', { value: k }, CATEGORIES[k] ?? k)));
  const found = el('p', { class: 'found', role: 'status' });
  const items = el('ul', { class: 'items' });

  const rows = await Promise.all(list.families.map(async (item) => {
    const family = await loadFamily(item);
    const first = family.types[Math.min(1, family.types.length - 1)];
    const words = [
      dutch(item.names), item.names.en, dutch(item.descriptions), CATEGORIES[item.category],
      ...item.classification.map((c) => c.code), ...item.types.flatMap((t) => [t.name, ...(t.aliases ?? [])]),
    ].join(' ').toLowerCase();
    const row = el('li', {}, el('a', { href: `#/${item.id}` },
      el('div', { class: 'thumb' }, drawing(resolve(family, first.path).solids, { dimensions: false })),
      el('div', {}, el('h2', {}, dutch(item.names)), el('p', {}, dutch(item.descriptions))),
      el('p', { class: 'facts' }, `${item.types.length} maten`, el('br'), `NL-SfB ${item.classification.find((c) => c.system.startsWith('NL-SfB'))?.code ?? 'onbekend'}`)));
    return { item, words, row };
  }));
  const filter = () => {
    const wanted = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = rows.filter((r) => (!kind.value || r.item.category === kind.value) && wanted.every((w) => r.words.includes(w)));
    // A search for one exact size, such as "he200a", opens that size.
    const exact = squash(search.value);
    for (const r of hits) {
      const type = r.item.types.find((t) => [t.name, ...(t.aliases ?? [])].some((n) => squash(n) === exact));
      r.row.firstChild.href = type ? `#/${r.item.id}/${type.id}` : `#/${r.item.id}`;
    }
    items.replaceChildren(...hits.map((r) => r.row));
    found.textContent = hits.length ? `${hits.length} van ${rows.length} onderdelen` : 'Niets gevonden. Zoek op een andere naam, maat of NL-SfB-code.';
  };
  search.addEventListener('input', filter);
  kind.addEventListener('change', filter);
  filter();
  app.replaceChildren(
    el('h1', {}, 'Bouwonderdelen voor Nederland'),
    el('p', { class: 'intro' }, 'Kies een onderdeel, pas de maten aan en bekijk de tekening, het model en de kosten. Alles is te downloaden als IFCX.'),
    el('div', { class: 'search' }, el('label', {}, el('span', {}, 'Zoeken op naam, maat of code'), search), el('label', {}, el('span', {}, 'Soort'), kind)),
    found,
    items,
    el('p', { class: 'small intro' }, `Uitgave ${list.edition}. `, el('a', { href: `${API}index.json` }, 'API voor programma’s')),
  );
  document.title = 'Library | OpenAEC';
}

function explain(error, family) {
  const parameter = family.parameters.find((p) => p.name === error.parameter);
  if (!parameter) return 'Deze combinatie van maten kan niet.';
  const name = plainLabel(parameter);
  const unit = unitOf(parameter);
  const computed = parameter.role === 'computed';
  const now = computed && Number.isFinite(error.value) ? `${name} wordt ${number(error.value, 1)} ${unit}. ` : `${name}: `;
  if (error.rule === 'minimum') return `${now}${computed ? 'Minimaal' : 'minimaal'} ${number(error.limit)} ${unit}.`;
  if (error.rule === 'maximum') return `${now}${computed ? 'Maximaal' : 'maximaal'} ${number(error.limit)} ${unit}.`;
  if (error.rule === 'integer') return `${name}: vul een heel getal in.`;
  return `${name}: vul een getal in.`;
}

function costTable(assembly, result) {
  const row = (line) => el('tr', {},
    el('td', {}, line.resource.name, el('div', { class: 'small' }, `Norm: ${STATUS[line.status]}${line.loss ? `, inclusief ${number(line.loss * 100)}% verlies` : ''}`)),
    el('td', { class: 'number' }, `${number(line.quantity)} ${line.resource.unit}`),
    el('td', { class: 'number' }, line.price ? money(line.price.amount, line.price.currency) : 'geen prijs', el('div', { class: 'small' }, line.price ? STATUS[line.price.status] : '')),
    el('td', { class: 'number' }, line.amount === null ? 'ontbreekt' : money(line.amount, result.currency)));
  const examples = result.lines.some((l) => l.price?.status === 'example' || l.status === 'example');
  return el('section', {},
    el('h2', {}, `Kosten: ${assembly.name}`),
    examples ? el('p', { class: 'warning' }, 'Voorbeeldbedragen. Deze prijzen en normen zijn verzonnen en niet bruikbaar voor een begroting.') : null,
    result.complete ? null : el('p', { class: 'warning' }, 'Niet alle prijzen zijn bekend. Het totaal is niet compleet.'),
    el('div', { class: 'scroll' }, el('table', {},
      el('thead', {}, el('tr', {}, el('th', {}, 'Middel'), el('th', { class: 'number' }, `Per ${assembly.unit}`), el('th', { class: 'number' }, 'Prijs'), el('th', { class: 'number' }, 'Bedrag'))),
      el('tbody', {}, ...result.lines.map(row)),
      el('tfoot', {}, el('tr', {}, el('td', { colspan: '3' }, `${result.complete ? 'Totaal' : 'Bekend deel'} per ${assembly.unit}, zonder btw en opslagen`), el('td', { class: 'number' }, result.currency ? money(result.subtotal, result.currency) : 'onbekend'))))));
}

async function component(list, id, typeId, current) {
  const item = list.families.find((f) => f.id === id);
  if (!item) {
    app.replaceChildren(el('h1', {}, 'Onderdeel niet gevonden'), el('p', { class: 'notice' }, el('a', { href: '#/' }, 'Bekijk alle onderdelen')));
    return;
  }
  const [family, materials, costDocuments] = await Promise.all([
    loadFamily(item), loadMaterials(list), Promise.all(Object.values(list.costs.files).map((f) => load(API + f.url))),
  ]);
  if (!current()) return;
  const costs = readCosts(costDocuments);
  const type = family.types.find((t) => t.id === typeId) ?? family.types[Math.min(1, family.types.length - 1)];
  const name = dutch(family.names);
  const editable = family.parameters.filter((p) => ['type', 'instance'].includes(p.role));
  const standard = resolve(family, type.path).values;

  const sheet = el('div', { class: 'view' });
  const canvas = el('canvas', { tabindex: '0', role: 'img', 'aria-label': `3D-model van ${name} ${type.name}. Draai met de pijltjestoetsen.` });
  const model = el('div', { class: 'view' }, canvas, el('p', { class: 'hint' }, 'Sleep om te draaien'));
  const message = el('p', { class: 'message', role: 'status' });
  const computed = el('dl');
  const prices = el('div');
  const inputs = new Map();

  for (const parameter of editable) {
    const boolean = parameter.kind === 'boolean';
    inputs.set(parameter.name, boolean
      ? el('input', { type: 'checkbox', checked: standard[parameter.name] })
      : el('input', { type: 'number', inputmode: 'decimal', step: parameter.kind === 'integer' ? '1' : 'any', value: String(standard[parameter.name]) }));
  }
  const read = () => Object.fromEntries(editable.map((p) => {
    const input = inputs.get(p.name);
    return [p.name, p.kind === 'boolean' ? input.checked : input.valueAsNumber];
  }));

  let space = null;
  function update() {
    for (const input of inputs.values()) input.removeAttribute('aria-invalid');
    let result;
    try {
      result = resolve(family, type.path, read());
    } catch (error) {
      inputs.get(error.parameter)?.setAttribute('aria-invalid', 'true');
      message.className = 'message problem';
      message.textContent = `${explain(error, family)} De pagina toont nog de vorige maten.`;
      sheet.classList.add('old');
      model.classList.add('old');
      return;
    }
    sheet.classList.remove('old');
    model.classList.remove('old');
    const changed = editable.some((p) => result.values[p.name] !== standard[p.name]);
    message.className = 'message';
    message.textContent = changed ? 'Je bekijkt aangepaste maten.' : 'Je bekijkt de standaardmaten.';
    sheet.replaceChildren(drawing(result.solids, { label: `2D-tekening van ${name}` }));
    space?.show(result.solids, materials);
    computed.replaceChildren(...family.parameters.filter((p) => ['computed', 'fixed'].includes(p.role))
      .flatMap((p) => [el('dt', {}, ...labelOf(p)), el('dd', {}, `${number(result.values[p.name])} ${unitOf(p)}`)]));
    const linked = costs.assemblies.filter((a) => a.links.includes(type.path));
    const chosen = linked.length ? linked : costs.assemblies.filter((a) => a.links.includes(family.path));
    prices.replaceChildren(...(chosen.length
      ? chosen.map((assembly) => costTable(assembly, priceAssembly({ ...costs, assembly, country: COUNTRY, values: result.values })))
      : [el('section', {}, el('h2', {}, 'Kosten'), el('p', {}, 'Voor dit onderdeel zijn nog geen kosten vastgelegd.'))]));
  }

  const choose = el('select', { onchange: (event) => { window.location.hash = `#/${id}/${event.target.value}`; } },
    ...family.types.map((t) => el('option', { value: t.id, selected: t === type }, t.name)));
  const form = el('form', { class: 'controls', oninput: (event) => { if (event.target !== choose) update(); }, onsubmit: (event) => event.preventDefault() },
    el('label', {}, el('span', {}, 'Standaardmaat'), choose),
    type.aliases.some((a) => a !== type.name) ? el('p', { class: 'small' }, `Ook bekend als ${type.aliases.filter((a) => a !== type.name).join(', ')}`) : null,
    el('div', { class: 'pair' }, ...editable.map((p) => (p.kind === 'boolean'
      ? el('label', { class: 'check' }, inputs.get(p.name), el('span', {}, ...labelOf(p)))
      : el('label', {}, el('span', {}, ...labelOf(p), unitOf(p) ? ` [${unitOf(p)}]` : ''), inputs.get(p.name))))),
    message,
    el('button', {
      type: 'button',
      onclick: () => {
        for (const p of editable) {
          if (p.kind === 'boolean') inputs.get(p.name).checked = standard[p.name];
          else inputs.get(p.name).value = String(standard[p.name]);
        }
        update();
      },
    }, 'Terug naar standaardmaten'));

  const { provenance } = family;
  app.replaceChildren(
    el('a', { class: 'back', href: '#/' }, 'Alle onderdelen'),
    el('h1', {}, name),
    el('p', { class: 'intro' }, dutch(family.descriptions)),
    el('div', { class: 'bench' }, el('div', { class: 'views' }, sheet, model), form),
    el('div', { class: 'details' },
      prices,
      el('section', {}, el('h2', {}, 'Eigenschappen'), computed),
      el('section', {}, el('h2', {}, 'Downloaden'),
        el('ul', { class: 'files' },
          ...[['family', 'Onderdeel met parameters en maten'], ['2d', '2D-tekeningen (IFCCAD)'], ['3d', '3D-modellen']]
            .map(([key, text]) => el('li', {}, el('a', { href: API + item.files[key].url, download: `${item.id}-${key}.ifcx` }, text)))),
        el('p', { class: 'small' }, 'De bestanden bevatten alle standaardmaten, niet je aangepaste maten.')),
      el('section', {}, el('h2', {}, 'Herkomst'),
        el('dl', { class: 'origin' },
          el('dt', {}, 'Versie'), el('dd', {}, `${family.identity.version} (proef)`),
          el('dt', {}, 'Bron'), el('dd', {}, provenance.source),
          el('dt', {}, 'Licentie'), el('dd', {}, family.identity.license === 'CC-BY-4.0'
            ? link('https://creativecommons.org/licenses/by/4.0/deed.nl', 'CC BY 4.0')
            : `${family.identity.license}, wordt CC BY 4.0 na toestemming van de bijdragers`),
          ...family.classification.flatMap((c) => [el('dt', {}, c.system), el('dd', {}, link(c.uri, c.code))])),
        provenance.note ? el('p', { class: 'small', style: 'margin-top:12px' }, provenance.note) : null)),
  );
  space = viewer(canvas);
  if (!space) model.replaceChildren(el('p', { class: 'notice', style: 'padding:24px' }, 'Deze browser kan het 3D-model niet tonen. Download het 3D-bestand hieronder.'));
  document.title = `${name} | OpenAEC Library`;
  update();
}

let visit = 0;
async function route() {
  visit += 1;
  const mine = visit;
  const [, id, type] = window.location.hash.split('/');
  try {
    const list = await load(`${API}${COUNTRY.toLowerCase()}/index.json`);
    if (id) await component(list, id, type, () => mine === visit);
    else await overview(list);
  } catch (error) {
    console.error(error);
    app.replaceChildren(el('p', { class: 'notice problem' }, 'De bibliotheek kon niet worden geladen. Controleer je verbinding en laad de pagina opnieuw.'));
  }
}
window.addEventListener('hashchange', async (event) => {
  const before = new URL(event.oldURL).hash.split('/')[1];
  await route();
  if (window.location.hash.split('/')[1] !== before) { window.scrollTo(0, 0); app.focus({ preventScroll: true }); }
});
route();
