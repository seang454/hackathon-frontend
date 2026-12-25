/** What a farmer typed: Khmer or Latin digits, with "1,150" and "1.150" both read as 1150. Empty is null, unreadable is NaN. */
export function parseAmount(text: string): number | null {
  const s = text.replace(/[០-៩]/g, (d) => String(d.charCodeAt(0) - 0x17e0)).replace(/\s/g, '');
  if (!s) return null;
  if (/^[1-9]\d{0,2}([.,]\d{3})+$/.test(s)) return Number(s.replace(/[.,]/g, ''));
  if (!/^\d{1,12}([.,]\d+)?$/.test(s)) return NaN;
  return Number(s.replace(',', '.'));
}

export interface Income {
  valueKhr: number;
  /** Value minus cost. Null until a cost is typed. */
  profitKhr: number | null;
  /** The price per kg that just pays the cost. */
  breakEvenKhr: number | null;
}

/** Kilograms as tonnes, with fewer digits for a big harvest: an average is not exact to the kilogram. */
export const tonnes = (kg: number) => ({ value: kg / 1000, digits: kg < 100_000 ? (kg < 10_000 ? 2 : 1) : 0 });

/** Plain arithmetic on the numbers in the boxes. No weather, yield or "suitability" factor. */
export function income(kg: number | null, price: number | null, cost: number | null): Income | null {
  if (kg === null || price === null || !Number.isFinite(kg) || !Number.isFinite(price)) return null;
  const valueKhr = kg * price;
  const known = cost !== null && Number.isFinite(cost);
  return { valueKhr, profitKhr: known ? valueKhr - cost : null, breakEvenKhr: known && kg > 0 ? cost / kg : null };
}

export const toUsd = (riel: number, rielPerUsd: number) => riel / rielPerUsd;
