// Symbols for fire service plans that the collections of Open PDF Studio do not
// have. Drawn here, on a grid of 64 by 64; they show the meaning and are not
// copies of the figures in a standard.
const RED = '#c8102e'; const GREEN = '#00843d'; const YELLOW = '#f7ce00'; const BLUE = '#1f5fae'; const GREY = '#9aa0a6'; const ORANGE = '#e07b1a';
const text = (t, x, y, size, colour = '#000', anchor = 'middle') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="bold" text-anchor="${anchor}" fill="${colour}" stroke="none">${t}</text>`;
const frame = '<rect x="4" y="4" width="56" height="56"/>';
const panel = (colour, mark = '') => `<rect x="6" y="20" width="52" height="24"/><path d="M6 44 L58 20 L58 44 Z" fill="${colour}" stroke="none"/><rect x="6" y="20" width="52" height="24"/>${mark}`;
const keySwitch = (mark, colour = RED, ink = '#fff') => `${frame}<circle cx="16" cy="44" r="6"/><path d="M16 38 L16 16 M16 18 L21 18 M16 24 L21 24" /><rect x="26" y="14" width="28" height="28" fill="${colour}"/>${mark === 'power' ? `<path d="M42 17 L35 29 L40 29 L37 39 L46 26 L41 26 Z" fill="#000" stroke="none"/>` : text(mark, 40, 33, 14, ink)}`;
const valve = (mark, colour) => `${frame}<path d="M12 28 L32 39 L12 50 Z M52 28 L32 39 L52 50 Z" fill="${colour}"/><path d="M4 39 L12 39 M52 39 L60 39"/>${text(mark, 32, 22, 15)}`;
const area = (mark, colour) => `${frame}<path d="M20 34 A12 12 0 0 1 44 34 Z" fill="${colour}"/><path d="M22 40 L14 54 M28 40 L24 55 M32 40 L32 56 M36 40 L40 55 M42 40 L50 54" stroke-dasharray="5 3"/>${text(mark, 32, 18, 11)}`;
const detector = (mark, sign) => `<rect x="4" y="14" width="34" height="34"/>${sign}${text(mark, 51, 48, 18)}`;
const line = (colour, dash, width = 4) => `<line x1="2" y1="32" x2="62" y2="32" stroke="${colour}" stroke-width="${width}" stroke-dasharray="${dash}"/>`;
const door = (extra) => `<path d="M4 40 L60 40 L60 48 L4 48 Z M12 40 L12 48 M52 40 L52 48 M12 40 L48 24"/>${extra}`;
const ring = (over, under) => `<rect x="12" y="12" width="40" height="40"/>${over ? '<line x1="12" y1="5" x2="52" y2="5" stroke-width="3"/>' : ''}${under ? '<line x1="12" y1="59" x2="52" y2="59" stroke-width="3"/>' : ''}`;
const truck = (fill) => `<path d="M4 22 L46 22 L46 42 L4 42 Z" fill="${fill}" stroke="${RED}"/><path d="M48 23 L54 23 Q60 25 60 32 Q60 39 54 41 L48 41 Z" fill="${fill}" stroke="${RED}"/><path d="M8 18 L16 18 M34 18 L42 18 M8 46 L16 46 M34 46 L42 46" stroke="${RED}" stroke-width="3"/>`;

export const SYMBOLS = [
  ['ingang-brandweer-hoofd', 'Ingang brandweer, hoofdingang', 'Fire service entrance, main', `<path d="M4 25 L34 25 L34 12 L60 32 L34 52 L34 39 L4 39 Z" fill="${RED}" stroke="${RED}"/>`],
  ['ingang-brandweer-overig', 'Ingang brandweer, overige', 'Fire service entrance, other', `<path d="M4 25 L34 25 L34 12 L60 32 L34 52 L34 39 L4 39 Z" stroke="${RED}" stroke-width="3"/>`],
  ['opstelplaats-voertuig', 'Opstelplaats brandweervoertuig', 'Fire engine position', truck(RED)],
  ['opstelplaats-voertuig-tweede', 'Opstelplaats volgend voertuig', 'Position of the next fire engine', truck('#ffffff')],
  ['sleutelkluis', 'Sleutelkluis', 'Key safe', `<rect x="4" y="4" width="56" height="56" stroke="${RED}" stroke-width="3"/><circle cx="32" cy="20" r="8" stroke="${RED}" stroke-width="4"/><path d="M32 28 L32 53 M32 43 L41 43 M32 51 L43 51" stroke="${RED}" stroke-width="4"/>`],
  ['sleutelbuis', 'Sleutelbuis', 'Key tube', `<circle cx="46" cy="32" r="12" stroke="${RED}" stroke-width="5"/><path d="M4 20 L16 20 L16 28 L34 28 L34 36 L16 36 L16 44 L4 44 Z" fill="${RED}" stroke="${RED}"/>`],
  ['brandmeldpaneel', 'Brandmeldpaneel', 'Fire alarm panel', panel(RED)],
  ['brandmeldcentrale-met-paneel', 'Brandmeldcentrale met paneel', 'Fire alarm control unit with panel', panel(RED, text('BMC', 32, 60, 13))],
  ['nevenpaneel', 'Nevenpaneel', 'Repeater panel', `<rect x="6" y="20" width="52" height="24"/><path d="M6 44 L58 20" stroke="${RED}" stroke-width="3"/>`],
  ['ontruimingspaneel', 'Ontruimingspaneel', 'Evacuation panel', panel(GREEN)],
  ['schakelaar-neon', 'Brandweerschakelaar neon', 'Fire service switch, neon signs', keySwitch('Ne')],
  ['schakelaar-cv', 'Brandweerschakelaar verwarming', 'Fire service switch, heating', keySwitch('CV')],
  ['schakelaar-elektriciteit', 'Brandweerschakelaar elektriciteit', 'Fire service switch, electricity', keySwitch('power', YELLOW)],
  ['schakelaar-luchtbehandeling', 'Brandweerschakelaar luchtbehandeling', 'Fire service switch, ventilation', keySwitch('LB')],
  ['schakelaar-rook-warmteafvoer', 'Brandweerschakelaar rook- en warmteafvoer', 'Fire service switch, smoke and heat vents', keySwitch('RW')],
  ['afsluiter-gas', 'Hoofdafsluiter gas', 'Main shut-off valve, gas', valve('G', YELLOW)],
  ['afsluiter-water', 'Hoofdafsluiter water', 'Main shut-off valve, water', valve('W', BLUE)],
  ['afsluiter-sprinkler', 'Hoofdafsluiter sprinkler', 'Main shut-off valve, sprinkler', valve('S', RED)],
  ['noodstop', 'Noodstop', 'Emergency stop', `${frame}<path d="M16 28 A16 16 0 0 1 48 28 Z" fill="${RED}"/><path d="M26 31 L38 31 L38 36 L45 36 L45 42 L19 42 L19 36 L26 36 Z" fill="#000" stroke="none"/>${text('STOP', 32, 56, 11)}`],
  ['hoofdschakelaar-elektriciteit', 'Hoofdschakelaar elektriciteit', 'Main electricity switch', `<rect x="4" y="16" width="56" height="32" fill="${YELLOW}"/><path d="M14 24 L30 38 L30 29 L48 41" stroke-width="3"/><path d="M52 44 L41 42 L47 35 Z" fill="#000" stroke="none"/>`],
  ['brandkraan-bovengronds', 'Brandkraan, bovengronds', 'Hydrant, above ground', `<path d="M24 58 L24 24 L16 24 L16 32 L10 32 L10 18 L24 18 Q24 8 32 6 Q40 8 40 18 L54 18 L54 32 L48 32 L48 24 L40 24 L40 58 Z" fill="${RED}"/><path d="M20 58 L44 58 M24 40 L40 40"/>`],
  ['brandkraan-ondergronds', 'Brandkraan, ondergronds', 'Hydrant, underground', `<ellipse cx="32" cy="50" rx="24" ry="9"/><path d="M27 50 L27 20 L18 12 L23 7 L32 15 L41 7 L46 12 L37 20 L37 50 Z" fill="${RED}"/>`],
  ['verzamelpunt-hulpdiensten', 'Uitgangsstelling brandweer', 'Fire service staging point', `<circle cx="32" cy="32" r="27" fill="${RED}"/><path d="M32 11 L37 26 L53 26 L40 35 L45 50 L32 41 L19 50 L24 35 L11 26 L27 26 Z" fill="#fff" stroke="none"/>`],
  ['blusgebied-schuim', 'Blusgebied schuim (AFFF)', 'Extinguishing area, foam (AFFF)', area('AFFF', YELLOW)],
  ['blusgebied-schuim-algemeen', 'Blusgebied schuim', 'Extinguishing area, foam', area('S', YELLOW)],
  ['blusgebied-water', 'Blusgebied water', 'Extinguishing area, water', area('W', RED)],
  ['blusgebied-co2', 'Blusgebied CO2', 'Extinguishing area, CO2', area('CO2', GREY)],
  ['blusgebied-watermist', 'Blusgebied watermist', 'Extinguishing area, water mist', area('Mist', ORANGE)],
  ['brandweerlift', 'Brandweerlift', 'Firefighters lift', `<path d="M4 12 L52 12 L52 20 L60 20 L60 44 L52 44 L52 52 L4 52 Z"/><path d="M4 12 L28 32 L4 52 Z M52 12 L28 32 L52 52 Z" fill="${RED}"/>`],
  ['lift', 'Lift', 'Lift', '<path d="M4 12 L52 12 L52 20 L60 20 L60 44 L52 44 L52 52 L4 52 Z M4 12 L52 52 M52 12 L4 52"/>'],
  ['scheiding-rookwerend', 'Rookwerende scheiding', 'Smoke barrier', line(GREEN, '5 4', 7)],
  ['scheiding-brandwerend-30', 'Brandwerende scheiding 30 minuten', 'Fire barrier, 30 minutes', line(RED, '7 4')],
  ['scheiding-brandwerend-60', 'Brandwerende scheiding 60 minuten', 'Fire barrier, 60 minutes', line(BLUE, '10 4 2 4')],
  ['vluchtroute-lijn', 'Vluchtroute', 'Escape route', `<path d="M2 32 L12 32 M22 32 L32 32 M42 32 L52 32" stroke="${GREEN}" stroke-width="4"/><path d="M10 24 L20 32 L10 40 Z M52 24 L62 32 L52 40 Z" fill="${GREEN}" stroke="none"/>`],
  ['deur-zelfsluitend', 'Zelfsluitende deur', 'Self-closing door', door('<path d="M30 14 L40 20 L22 28 L40 36 L30 44"/>')],
  ['deur-zelfsluitend-vrijloop', 'Zelfsluitende deur, sluit bij brandalarm', 'Self-closing door, closes on alarm', door('<path d="M30 14 L40 20 L22 28 L40 36 L30 44 M26 4 L34 12 M34 4 L26 12"/>')],
  ['deur-vergrendeld-alarm', 'Deur, ontgrendelt bij brandalarm', 'Door, unlocks on alarm', door('<path d="M30 14 L30 56 M26 4 L34 12 M34 4 L26 12 M26 56 L34 64 M34 56 L26 64"/>')],
  ['doorvoer-brandwerend', 'Brandwerende doorvoer', 'Fire-stopped penetration', '<path d="M2 32 L18 32 M46 32 L62 32"/><rect x="18" y="18" width="28" height="28"/>'],
  ['melder-vlam', 'Vlammelder (F)', 'Flame detector (F)', detector('F', '<path d="M21 42 Q12 36 18 28 Q20 26 20 19 Q30 27 29 35 Q28 40 21 42 Z"/>')],
  ['melder-rook', 'Rookmelder (R)', 'Smoke detector (R)', detector('R', '<path d="M22 19 Q12 25 20 31 Q28 37 19 43"/>')],
  ['melder-temperatuur', 'Temperatuurmelder (T)', 'Heat detector (T)', detector('T', '<path d="M21 18 L21 36"/><circle cx="21" cy="40" r="4" fill="#000"/>')],
  ['melder-ultrasoon', 'Ultrasoonmelder (U)', 'Ultrasonic detector (U)', detector('U', '<path d="M12 40 L21 22 L30 40"/>')],
  ['melder-gas', 'Gasmelder (G)', 'Gas detector (G)', detector('G', '<circle cx="14" cy="31" r="5"/><path d="M22 27 L33 22 M22 31 L34 31 M22 35 L33 40"/>')],
  ['melder-onder-vloer', 'Melder onder de vloer', 'Detector below the floor', ring(false, true)],
  ['melder-boven-plafond', 'Melder boven het plafond', 'Detector above the ceiling', ring(true, false)],
  ['melder-boven-en-onder', 'Melder boven het plafond en onder de vloer', 'Detector above the ceiling and below the floor', ring(true, true)],
  ['verbod-lift-bij-brand', 'Lift niet gebruiken bij brand', 'Do not use lift in case of fire', `<rect x="20" y="18" width="24" height="30"/><path d="M32 18 L32 48 M26 28 L26 38 M23 31 L26 28 L29 31 M38 28 L38 38 M35 35 L38 38 L41 35"/><circle cx="32" cy="32" r="26" stroke="${RED}" stroke-width="5"/><path d="M14 14 L50 50" stroke="${RED}" stroke-width="5"/>`],
  ['gevaarlijke-stof-bord', 'Bord gevaarlijke stof (GI en VN)', 'Dangerous goods plate (hazard and UN number)', `<rect x="4" y="12" width="56" height="40" fill="${ORANGE}"/><path d="M4 32 L60 32"/>${text('GI', 32, 28, 15)}${text('VN', 32, 48, 15)}`],
  ['gevarendiamant', 'Gevarendiamant', 'Hazard diamond', `<path d="M32 4 L46 18 L32 32 L18 18 Z" fill="${RED}"/><path d="M18 18 L32 32 L18 46 L4 32 Z" fill="${BLUE}"/><path d="M46 18 L60 32 L46 46 L32 32 Z" fill="${YELLOW}"/><path d="M32 32 L46 46 L32 60 L18 46 Z" fill="#fff"/>`],
  ['bhv-post', 'BHV-post', 'Emergency response post', `<rect x="4" y="4" width="56" height="56" fill="${GREEN}" stroke="${GREEN}"/><path d="M12 42 A20 20 0 0 1 52 42 Z" stroke="#fff" stroke-width="3"/><path d="M8 47 L56 47" stroke="#fff" stroke-width="3"/>${text('BHV', 32, 39, 12, '#fff')}`],
  ['evacuatiestoel', 'Evacuatiestoel', 'Evacuation chair', `<rect x="4" y="4" width="56" height="56" fill="${GREEN}" stroke="${GREEN}"/><circle cx="25" cy="16" r="4" fill="#fff" stroke="none"/><path d="M24 23 L28 36 L40 36 L44 47" stroke="#fff" stroke-width="4"/><path d="M18 20 L23 41 L38 41" stroke="#fff"/><circle cx="26" cy="47" r="3" stroke="#fff"/><path d="M10 54 L22 54 M34 54 L56 54" stroke="#fff"/>`],
  ['ademlucht', 'Ademluchttoestel', 'Breathing apparatus', `<rect x="4" y="4" width="56" height="56" fill="${GREEN}" stroke="${GREEN}"/><path d="M12 20 Q24 8 36 20 L34 36 Q24 46 14 36 Z" stroke="#fff" stroke-width="3"/><circle cx="24" cy="37" r="4" fill="#fff" stroke="none"/><rect x="43" y="14" width="9" height="30" rx="4" fill="#fff" stroke="none"/><path d="M24 41 L24 52 L47 52 L47 44" stroke="#fff"/>`],
];
export const wrap = (inner) => `<svg viewBox="0 0 64 64" fill="none" stroke="#000" stroke-width="2">${inner}</svg>`;
