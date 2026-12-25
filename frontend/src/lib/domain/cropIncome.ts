import type { Bilingual } from '@/types/domain';

/**
 * Reference numbers for the income calculator. Each one was read in its source and carries that source and its date.
 * A crop without a real source has no entry here, so its box stays empty. Never add a number without both.
 */
export interface PriceOption {
  id: string;
  /** What is sold, in the form the price is for. */
  label: Bilingual;
  /** Riel per kg. The box starts with the lower one. */
  low: number;
  high: number;
  where: Bilingual;
  /** The day the price is for (or the day it was published), YYYY-MM-DD. */
  date: string;
  source: Bilingual;
  url: string;
  /** Survey average, only where the survey and the price are for the same product. */
  averageKgPerHa?: number;
}

export const AVERAGE_SOURCE = {
  label: {
    en: 'Cambodia Agriculture Survey 2024, National Institute of Statistics (harvests July 2023 to June 2024)',
    kh: 'អង្កេតកសិកម្មកម្ពុជា ឆ្នាំ២០២៤ វិទ្យាស្ថានជាតិស្ថិតិ (ការប្រមូលផលពីខែកក្កដា ២០២៣ ដល់ខែមិថុនា ២០២៤)',
  },
  url: 'https://nis.gov.kh/nis/CAS/2024/Cambodia_Agriculture_Survey_2024.pdf',
};

/** National Bank of Cambodia official rate, as published by the General Department of Taxation. */
export const EXCHANGE = { rielPerUsd: 4084, date: '2026-12-25', url: 'https://www.tax.gov.kh/en/exchange-rate' };

const RICE_SOURCE = {
  date: '2026-07-31',
  source: { en: 'Cambodia Rice Federation, reported by The One News Asia', kh: 'សហព័ន្ធស្រូវអង្ករកម្ពុជា ផ្សាយដោយ The One News Asia' },
  url: 'https://theonenewsasia.com/posts/2cn5hd3',
};
const RICE: PriceOption[] = [
  {
    id: 'om', label: { en: 'OM, wet paddy', kh: 'ស្រូវអូអឹម (OM) សើម' }, low: 920, high: 1020,
    where: { en: 'at the field, several provinces', kh: 'នៅស្រែ ក្នុងខេត្តមួយចំនួន' }, averageKgPerHa: 3200, ...RICE_SOURCE,
  },
  {
    id: 'ir504', label: { en: 'IR 504, wet paddy', kh: 'ស្រូវអ៊ីអ៊ែរ ៥០៤ សើម' }, low: 880, high: 960,
    where: { en: 'Prey Veng, Takeo, Kandal', kh: 'ព្រៃវែង តាកែវ កណ្ដាល' }, averageKgPerHa: 3200, ...RICE_SOURCE,
  },
  {
    id: 'senkraob', label: { en: 'Sen Kra Ob (fragrant), wet paddy', kh: 'ស្រូវសែនក្រអូប សើម' }, low: 1080, high: 1150,
    where: { en: 'Banteay Meanchey, Kampong Cham', kh: 'បន្ទាយមានជ័យ កំពង់ចាម' }, averageKgPerHa: 2360, ...RICE_SOURCE,
  },
];

const CASSAVA_SOURCE = {
  date: '2026-10-29',
  source: { en: 'Cambodian Cassava Farmers Association, reported by Cambodianess', kh: 'សមាគមកសិករដំឡូងមីកម្ពុជា ផ្សាយដោយ Cambodianess' },
  url: 'https://cambodianess.com/index.php/article/cambodias-cassava-farmers-need-more-than-easier-exports-to-get-better-prices',
};
const CORN_SOURCE = {
  date: '2026-12-23',
  source: { en: 'Farmers and buyers, reported by Kampuchea Thmey', kh: 'កសិករ និងអ្នកប្រមូលទិញ ផ្សាយដោយ កម្ពុជាថ្មី' },
  url: 'https://www.kampucheathmey.com/local-news/1233356',
};

const PRICES: Record<string, PriceOption[]> = {
  RICE_WET: RICE,
  RICE_DRY: RICE,
  CASSAVA: [
    {
      id: 'near', label: { en: 'Fresh roots, near an export road', kh: 'មើមស្រស់ ជិតផ្លូវនាំចេញ' }, low: 500, high: 600,
      where: { en: 'near major export routes', kh: 'ជិតផ្លូវនាំចេញធំៗ' }, averageKgPerHa: 12690, ...CASSAVA_SOURCE,
    },
    {
      id: 'far', label: { en: 'Fresh roots, remote area', kh: 'មើមស្រស់ តំបន់ដាច់ស្រយាល' }, low: 200, high: 400,
      where: { en: 'remote areas', kh: 'តំបន់ដាច់ស្រយាល' }, averageKgPerHa: 12690, ...CASSAVA_SOURCE,
    },
  ],
  // The survey average for maize (5,720 kg/ha) does not say grain or cobs, so no harvest is filled in.
  CORN: [
    {
      id: 'grain', label: { en: 'Red corn grain, about 30% moisture', kh: 'ពោតក្រហមគ្រាប់ សំណើមប្រហែល ៣០%' }, low: 860, high: 870,
      where: { en: 'Pailin', kh: 'ប៉ៃលិន' }, ...CORN_SOURCE,
    },
    {
      id: 'cob', label: { en: 'Red corn cobs', kh: 'ពោតក្រហមទាំងស្នូល' }, low: 660, high: 700,
      where: { en: 'Pailin', kh: 'ប៉ៃលិន' }, ...CORN_SOURCE,
    },
  ],
  // The 2024 survey gives no average harvest for black pepper.
  PEPPER: [
    {
      id: 'black', label: { en: 'Black pepper, standard', kh: 'ម្រេចខ្មៅ ធម្មតា' }, low: 25000, high: 26500,
      where: { en: 'Cambodian market', kh: 'ទីផ្សារក្នុងស្រុក' }, date: '2026-01-27',
      source: { en: 'Cambodia Pepper and Spices Federation, reported by Kampuchea Thmey', kh: 'សហព័ន្ធម្រេច និងគ្រឿងទេសកម្ពុជា ផ្សាយដោយ កម្ពុជាថ្មី' },
      url: 'https://en.kampucheathmey.com/economy/1113221/',
    },
  ],
  CASHEW: [
    {
      id: 'raw', label: { en: 'Raw cashew nuts', kh: 'គ្រាប់ស្វាយចន្ទីឆៅ' }, low: 8200, high: 8200,
      where: { en: 'Cambodian market', kh: 'ទីផ្សារក្នុងស្រុក' }, date: '2026-07-24', averageKgPerHa: 810,
      source: { en: 'Cashew Nut Association of Cambodia, reported by Cambodianess', kh: 'សមាគមស្វាយចន្ទីកម្ពុជា ផ្សាយដោយ Cambodianess' },
      url: 'https://cambodianess.com/article/cambodias-raw-cashew-nut-exports-hit-175-bln-usd-in-h1-2026',
    },
  ],
};

const DAY_MS = 86_400_000;
/** Nobody may have updated this file, so a price stops being filled in after a year. */
export const MAX_PRICE_AGE_DAYS = 365;

export const daysSince = (date: string, now: number) => Math.max(0, Math.floor((now - Date.parse(`${date}T00:00:00+07:00`)) / DAY_MS));

export function priceOptions(crop: { code: string; nameEn: string }, now: number): PriceOption[] {
  // Cashew is not in the crop list, so it can only be typed in.
  const key = crop.code === 'CUSTOM' && /cashew|ស្វាយចន្ទី/i.test(crop.nameEn) ? 'CASHEW' : crop.code;
  return (PRICES[key] ?? []).filter((p) => daysSince(p.date, now) <= MAX_PRICE_AGE_DAYS);
}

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

/** Plain arithmetic on the numbers in the boxes. No weather, yield or "suitability" factor. */
export function income(kg: number | null, price: number | null, cost: number | null): Income | null {
  if (kg === null || price === null || !Number.isFinite(kg) || !Number.isFinite(price)) return null;
  const valueKhr = kg * price;
  const known = cost !== null && Number.isFinite(cost);
  return { valueKhr, profitKhr: known ? valueKhr - cost : null, breakEvenKhr: known && kg > 0 ? cost / kg : null };
}

export const toUsd = (riel: number) => riel / EXCHANGE.rielPerUsd;
