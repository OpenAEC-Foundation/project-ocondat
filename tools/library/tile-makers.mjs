// The maker of a roof tile, as the page names it, from the words that a size can be found by.
const NAMES = {
  Wienerberger: 'Wienerberger', Koramic: 'Wienerberger', 'BMI Monier': 'BMI Monier', Monier: 'BMI Monier', Nelskamp: 'Nelskamp', Creaton: 'Creaton', Dijkstra: 'Dijkstra', Laumans: 'Laumans',
  'Meyer-Holsen': 'Meyer-Holsen', Röben: 'Röben', Edilians: 'Edilians', 'La Escandella': 'La Escandella', Erlus: 'Erlus', Marley: 'Marley', Jacobi: 'Jacobi', SVK: 'SVK', Cedral: 'Cedral', PREFA: 'PREFA',
};

/** Sizes that are a model of a maker get that maker, with the name of the model as the article. */
export const withMakers = (families) => families.map((f) => ({
  ...f,
  types: f.types.map((t) => {
    const word = t.product ? undefined : Object.keys(NAMES).find((n) => t.aliases.includes(n) || t.name.startsWith(`${n} `));
    if (!word) return t;
    const model = t.aliases.find((a) => a !== word && t.name.endsWith(a)) ?? t.name.replace(`${word} `, '');
    return { ...t, product: { manufacturer: NAMES[word], article: model } };
  }),
}));
