// Reads the cost files and works out a cost item. A price that is missing is
// reported and never counted as zero.
import { evaluate } from './formula.mjs';

const RANK = { verified: 0, unverified: 1, example: 2 };
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

export const cents = (amount) => Math.round((amount + Number.EPSILON) * 100) / 100;

/** Collect resources, cost items and prices from IFCX documents. */
export function readCosts(documents) {
  const nodes = documents.flatMap((d) => d.data ?? []);
  const pick = (attribute) => nodes.filter((n) => n.attributes?.[attribute]).map((n) => ({
    path: n.path,
    name: n.attributes['openaec::label'],
    links: (n.attributes['openaec::links'] ?? []).filter((l) => l.relation === 'costs').map((l) => l.target),
    ...n.attributes[attribute],
  }));
  return {
    resources: new Map(pick('openaec::cost::resource').map((r) => [r.path, r])),
    assemblies: pick('openaec::cost::assembly'),
    prices: pick('openaec::cost::price'),
  };
}

/** The price for one resource in one country: best status first, then newest. */
export function findPrice(prices, resource, country) {
  return prices
    .filter((p) => p.resource === resource && p.country === country && typeof p.amount === 'number')
    .sort((a, b) => RANK[a.status] - RANK[b.status] || String(b.date ?? '').localeCompare(String(a.date ?? '')))[0] ?? null;
}

/** Work out one cost item with the resolved parameters of the linked type. */
export function priceAssembly({ assembly, resources, prices, values, country }) {
  const messages = [];
  let currency = null;
  const lines = assembly.lines.map((line) => {
    const resource = resources.get(line.resource);
    if (!resource) throw new Error(`Cost line "${line.id}": unknown resource ${line.resource}`);
    const net = evaluate(line.norm, (name) => (own(values, name) ? values[name] : undefined));
    if (typeof net !== 'number' || net < 0) throw new Error(`Cost line "${line.id}": the norm must be a number from 0`);
    const quantity = net * (1 + (line.loss ?? 0));
    const price = findPrice(prices, line.resource, country);
    if (!price) {
      messages.push(`${resource.name}: geen prijs voor ${country}`);
      return { ...line, resource, net, quantity, price: null, amount: null };
    }
    if (price.unit !== `${price.currency}/${resource.unit}`) {
      throw new Error(`Price of ${resource.name}: unit ${price.unit} does not fit ${resource.unit}`);
    }
    if (currency && currency !== price.currency) throw new Error('Cost lines use different currencies');
    currency = price.currency;
    if (price.status !== 'verified') {
      messages.push(`${resource.name}: ${price.status === 'example' ? 'voorbeeldprijs' : 'prijs niet geverifieerd'}`);
    }
    return { ...line, resource, net, quantity, price, amount: cents(quantity * price.amount) };
  });
  return {
    lines,
    currency,
    complete: lines.every((l) => l.amount !== null),
    subtotal: cents(lines.reduce((sum, l) => sum + (l.amount ?? 0), 0)),
    messages,
  };
}
