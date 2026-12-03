// Shared constants and formatters for the statistics page.

// Consumer price index, yearly average of the monthly CPI (base 2013 = 100), rescaled so that 2019 = 1.
// Source: Statbel open data, "CPI All base years"
// https://statbel.fgov.be/en/open-data/consumer-price-index-and-health-index
// Add the new year here when its 12 months are published (average of the monthly index / 2019 average).
export const CPI = {
  2019: 1,
  2020: 1.0074,
  2021: 1.0320,
  2022: 1.1310,
  2023: 1.1768,
  2024: 1.2138,
  2025: 1.2438
};
export const CPI_BASE_YEAR = 2019;

// Governments of the Fédération Wallonie-Bruxelles. An election year mixes an outgoing and an
// incoming team, so the ministers of that year are shown in two groups.
export const GOVERNMENTS = [
  { name: 'Gouvernement Demotte', from: 2014, to: 2019 },
  { name: 'Gouvernement Jeholet', from: 2019, to: 2024 },
  { name: 'Gouvernement Degryse', from: 2024, to: 2029 }
];
export const ELECTION_YEARS = [2019, 2024];

// Chart colours (FWB chart palette, brand-kit): one accent, grey for context.
export const ACCENT = '#274ea7';
export const CONTEXT = '#c3c2b7';
export const GRID = '#e5e7eb';
export const AXIS = '#d1d5db';

const NB = s => String(s).replace(/\u202f/g, '\u00a0');
const NUM_F = new Intl.NumberFormat('fr-FR');
const ONE_DEC = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const TWO_DEC = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const PCT_F = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 0 });
const PCT_SIGNED_F = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 0, signDisplay: 'exceptZero' });
const SIGNED_F = new Intl.NumberFormat('fr-FR', { signDisplay: 'exceptZero' });

export const num = v => NB(NUM_F.format(v));
export const signed = v => NB(SIGNED_F.format(v));
// 3539200000 -> "3,54 Md€"
export const billions = v => NB(`${TWO_DEC.format(v / 1e9)} Md€`);
// 971000000 -> "971,0" (unit in the column header)
export const millions = v => NB(ONE_DEC.format(v / 1e6));
export const millionsEur = v => (v >= 0.05e6 ? `${millions(v)} M€` : v > 0 ? '< 0,1 M€' : '–');
export const pct = r => (r > 0 && r < 0.005 ? '< 1 %' : NB(PCT_F.format(r)));
export const pctSigned = r => NB(PCT_SIGNED_F.format(r));

export const sum = values => values.reduce((a, b) => a + (b ?? 0), 0);
export const sumBy = (rows, key, valueKey) => rows.reduce((acc, r) => {
  acc[r[key]] = (acc[r[key]] ?? 0) + (r[valueKey] ?? 0);
  return acc;
}, {});

// "Jean-Claude MARCOURT" -> "Jean-Claude Marcourt": the source mixes upper-case and title-case names.
export const titleCase = name => String(name)
  .split(' ')
  .map(w => (w.length > 1 && w === w.toUpperCase() ? w[0] + w.slice(1).toLowerCase() : w))
  .join(' ')
  .replace(/-(\p{Ll})/gu, (_, c) => `-${c.toUpperCase()}`);

// "M - personne morale" -> "Personne morale"
export const cleanBeneficiary = value => {
  const match = String(value).match(/^[A-Z] - (.+)$/);
  return match ? match[1].charAt(0).toUpperCase() + match[1].slice(1) : String(value);
};
