// Price library in the JSON format of Open Calc Studio. Example amounts stay
// behind: in an estimate they could pass for real prices.
import { findPrice } from './cost.mjs';

export function calcPriceLibrary(costs, { country, edition }) {
  return {
    version: edition,
    id: `ocondat-${country.toLowerCase()}`,
    name: `Ocondat ${country}`,
    region: country,
    currency: 'EUR',
    description: 'Middelen uit de Ocondat-bibliotheek. Een leeg bedrag betekent dat er nog geen bruikbare prijs is.',
    resources: [...costs.resources.values()].filter((r) => r.status === 'active').map((r) => {
      const price = findPrice(costs.prices.filter((p) => p.status !== 'example'), r.path, country);
      return {
        id: r.id,
        code: r.code,
        description: r.name,
        unit: r.unit,
        resourceType: r.kind,
        category: r.category,
        defaultUnitPrice: price?.status === 'verified' ? price.amount : null,
        referenceUnitPrice: price?.status === 'unverified' ? price.amount : null,
        source: price?.source ?? 'Ocondat, nog geen prijs',
        priceDate: price?.date ?? null,
        priceStatus: price?.status ?? 'unverified',
        region: country,
        currency: price?.currency ?? 'EUR',
        vatBasis: price?.vat ?? 'unknown',
      };
    }),
  };
}
