// Makes the precast basements of Van den Berg Beton from the maker's own size list.
//   node tools/library/import-vandenberg.mjs
import { readFileSync } from 'node:fs';
import { B, H, IFC, L, NLSFB, PLACE, T, box, documentOf, size, type, writeFamilies } from './import-library-parts.mjs';

const LIST = JSON.parse(readFileSync(new URL('sources/vandenberg/basements.json', import.meta.url), 'utf8'));
const fixed = (name, unit, nl, en) => ({ name, symbol: name, kind: 'number', unit, role: 'fixed', names: T(nl, en) });
const C = 'beton-prefab';
const TW = size('tw', 't_w', 'Wanddikte', 'Wall thickness');
const TV = size('tv', 't_v', 'Vloerdikte', 'Floor thickness');
const TD = size('td', 't_d', 'Dikte dek', 'Thickness of the top slab');
/** Walls, floor and top slab of the two series, as the headings of the list say. */
const SERIES = { S: { tw: 120, tv: 160, td: 120, nl: 'standaard', en: 'standard' }, Z: { tw: 160, tv: 200, td: 200, nl: 'zwaar', en: 'heavy' } };

const basements = (id, series, lid, preview) => {
  const { tw, tv, td, nl, en } = SERIES[series];
  const top = lid ? 'h - td' : 'h';
  return {
    id, category: 'foundations', folder: '16-fundering', lod: 200, preview, material: C,
    name: [`Prefab kelder Van den Berg, ${nl}${lid ? ', met dek' : ''}`, `Precast basement Van den Berg, ${en}${lid ? ', with top slab' : ''}`],
    text: [`Betonnen kelder uit één stuk met wanden van ${tw / 10} cm en een vloer van ${tv / 10} cm${lid ? `, met een dek van ${td / 10} cm` : ', zonder dek'}.`, `Concrete basement in one piece with walls of ${tw / 10} cm and a floor of ${tv / 10} cm${lid ? `, with a top slab of ${td / 10} cm` : ', without a top slab'}.`],
    classification: [IFC('IfcElementAssembly'), NLSFB(PLACE)],
    parameters: [L, B, H, TW, TV, ...(lid ? [TD] : []), fixed('m', 'kg', 'Massa', 'Mass'), fixed('V', 'm3', 'Inhoud', 'Volume inside')],
    nodes: [
      box('vloer', [0, 'l'], ['-b/2', 'b/2'], [0, 'tv'], C), box('voor', [0, 'l'], ['-b/2', 'tw - b/2'], ['tv', top], C), box('achter', [0, 'l'], ['b/2 - tw', 'b/2'], ['tv', top], C),
      box('links', [0, 'tw'], ['tw - b/2', 'b/2 - tw'], ['tv', top], C), box('rechts', ['l - tw', 'l'], ['tw - b/2', 'b/2 - tw'], ['tv', top], C), ...(lid ? [box('dek', [0, 'l'], ['-b/2', 'b/2'], ['h - td', 'h'], C)] : []),
    ],
    types: LIST.sizes.filter(([code]) => code.endsWith(series + (lid ? 'M' : 'Z'))).map(([code, l, b, h, litres, m]) => {
      const cm = [l, b, h].map((x) => x / 10).join(' x ');
      return type(`Kelder ${code}, ${cm} cm`, `Basement ${code}, ${cm} cm`, { l, b, h, tw, tv, ...(lid ? { td } : {}), m, V: litres / 1000 }, [code, cm.replaceAll(' ', ''), `${l}x${b}x${h}`, `Van den Berg ${code}`], code.toLowerCase());
    }),
    note: `De maten zijn buitenwerks. De massa en de inhoud komen uit de lijst.${lid && series === 'Z' ? ' Bij 78XB25ZM en 78XB27ZM wordt het dek los geleverd.' : ''} Een rand onder aan de vloer, het trapgat, sparingen en wapening zijn niet getekend. Vraag de fabrikant naar de actuele reeks.`,
    sources: [{ name: 'Van den Berg Beton, Matenlijst 2024', url: LIST.url, consulted: LIST.consulted, use: 'De code, de buitenmaten, de dikten, de inhoud en de massa' }],
  };
};
export const BASEMENTS = [basements('kelderbak', 'S', false, '68xb23sz'), basements('kelderbak-dek', 'S', true, '68xb23sm'), basements('kelderbak-zwaar', 'Z', false, '68xb23zz'), basements('kelderbak-zwaar-dek', 'Z', true, '68xb23zm')];
export const build = () => BASEMENTS.map(documentOf);

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-vandenberg.mjs')) writeFamilies(BASEMENTS);
