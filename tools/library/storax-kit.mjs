// What the two importers of the Storax range share: the sections of the aluminium profiles, the kinds of
// component, and short forms for a type and its source.
import { readFileSync } from 'node:fs';
import { IFC, SFB, type } from './import-library-parts.mjs';
import { READ } from './import-cranes.mjs';
import { ALU, node, row } from './climate.mjs';

/** Sections in mm: blades and holders with x as the depth from the outside, carriers with x along the wall. */
export const DATA = JSON.parse(readFileSync(new URL('sources/storax/profiles.json', import.meta.url), 'utf8'));
export const slug = (v) => String(v).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const round = (v) => Math.round(v * 100) / 100;
export const nl = (v) => String(v).replace('.', ',');

const SITE = 'https://www.storax.nl/producten/';
export const from = (page = '', use = 'De maten') => ({ name: 'Storax, productinformatie', url: `${SITE}${page}`, consulted: READ, use });
export const DRAWN = { name: 'Storax, profieltekeningen', url: SITE, consulted: READ, use: 'De vereenvoudigde doorsneden' };

const KINDS = {
  wall: ['57-luchtbehandeling', 'ventilation', 'IfcAirTerminal', '57.1'], part: ['57-luchtbehandeling', 'ventilation', 'IfcMember', '57.1'], hood: ['57-luchtbehandeling', 'ventilation', 'IfcAirTerminal', '57.1'],
  door: ['31-kozijnen', 'windows', 'IfcDoor', '31.3'], sun: ['31-kozijnen', 'windows', 'IfcShadingDevice', '41'], cladding: ['31-kozijnen', 'windows', 'IfcCovering', '41.1'],
  floor: ['23-vloeren', 'floors', 'IfcDoor', '43'], roof: ['27-daken', 'roofs', 'IfcDoor', '37.22'], rail: ['34-balustrades', 'stairs', 'IfcRailing', '34.11'], mat: ['72-vaste-inrichting', 'furniture', 'IfcCovering', '43.1'],
};
export const make = (id, name, text, kind, options) => {
  const [folder, category, ifc, sfb] = KINDS[kind];
  return { id: `storax-${id}`, name, text, folder, category, lod: 350, material: ALU, classification: [IFC(ifc), SFB(sfb)], ...options, nodes: options.nodes.flat(9).filter(Boolean), preview: options.preview ?? options.types[0].id };
};
/** One product of the range; `aliases` are other words for it. */
export const item = (name, values, aliases = [], id = slug(name), english = name, more = {}) => ({ ...type(name, english, values, aliases, id), product: { manufacturer: 'Storax', article: more.article ?? name.split(',')[0] }, ...(more.shape ? { shape: more.shape } : {}) });

/** Loops moved by dx and dz, and stretched by kx and kz. */
export const moved = (loops, dx = 0, dz = 0, kx = 1, kz = kx) => loops.map((loop) => loop.map(([x, z]) => [round(x * kx + dx), round(z * kz + dz)]));
/** The named sections that a type carries. */
export const shapeOf = (profiles) => ({ profiles: Object.entries(profiles).map(([name, loops]) => ({ name, loops })) });
/** A section of the type, moved and turned where asked. */
export const own = (id, name, values = {}) => node(id, 'typeProfile', values, { name });
/** A section of the type drawn out along x, as often as asked. */
export const along = (id, name, values, material = ALU, place = {}) => [own(`${id}-vorm`, name, place), node(id, 'row', { x0: 0, ...values }, { profile: `${id}-vorm`, material })];
/** The same up along z, with x along the wall. */
export const standing = (id, name, values, material = ALU, place = {}) => [own(`${id}-vorm`, name, place), node(id, 'standing', { z0: 0, ...values }, { profile: `${id}-vorm`, material })];
/** The outline of a tube b x h with a wall t. */
export const tubular = (b, h, t) => [[[0, 0], [b, 0], [b, h], [0, h]], [[t, t], [b - t, t], [b - t, h - t], [t, h - t]]];
export const only = (when, value = 1) => `if(${when}, ${value}, 0)`;
export { row };
