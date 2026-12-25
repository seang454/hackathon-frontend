/** `/agriculture/numbers`: what administrators and the open data imports keep in the database. */
export interface NumberValue {
  low: number;
  high: number;
  /** Only for market prices: the middle price, and how many markets reported one. */
  middle: number | null;
  places: number | null;
  /** The day the number is for, YYYY-MM-DD. */
  date: string;
  whereEn: string | null;
  whereKh: string | null;
  sourceEn: string;
  sourceKh: string;
  url: string;
}

export interface CropItem {
  code: string;
  /** RICE, or the crop code. One crop can be sold in several forms, each with its own price. */
  crop: string;
  nameEn: string;
  nameKh: string;
  /** The source does not say in which form the crop was weighed, so it is never multiplied by a price. */
  averageUnclear: boolean;
  /** Kilograms per harvested hectare. */
  average: NumberValue | null;
  /** Riel per kg, paid to farmers. */
  price: NumberValue | null;
  /** Riel per kg, wholesale in town markets. */
  market: NumberValue | null;
}

export interface CropNumbers {
  items: CropItem[];
  usdRate: NumberValue | null;
}

const survey = (kgPerHa: number): NumberValue => ({
  low: kgPerHa, high: kgPerHa, middle: null, places: null, date: '2024-06-30', whereEn: null, whereKh: null,
  sourceEn: 'Cambodia Agriculture Survey 2024, National Institute of Statistics',
  sourceKh: 'អង្កេតកសិកម្មកម្ពុជា ឆ្នាំ២០២៤ វិទ្យាស្ថានជាតិស្ថិតិ',
  url: 'https://nis.gov.kh/nis/CAS/2024/Cambodia_Agriculture_Survey_2024.pdf',
});
const item = (code: string, crop: string, nameEn: string, nameKh: string, average: number | null): CropItem => ({
  code, crop, nameEn, nameKh, averageUnclear: crop === 'CORN', average: average === null ? null : survey(average), price: null, market: null,
});

/**
 * Used only while the server cannot give the numbers. It holds the averages of the national survey and one dollar rate.
 * Prices are left out, because an old copy of a price is worse than an empty box.
 */
export const BACKUP_NUMBERS: CropNumbers = {
  items: [
    item('RICE_OM', 'RICE', 'Ordinary rice', 'ស្រូវធម្មតា', 3200),
    item('RICE_SENKRAOB', 'RICE', 'Fragrant rice', 'ស្រូវក្រអូប', 2360),
    item('CASSAVA_NEAR', 'CASSAVA', 'Fresh roots', 'មើមស្រស់', 12690),
    item('CORN_GRAIN', 'CORN', 'Corn', 'ពោត', 5720),
    item('MANGO', 'MANGO', 'Mango', 'ស្វាយ', 6560),
    item('CASHEW', 'CASHEW', 'Raw cashew nuts', 'គ្រាប់ស្វាយចន្ទីឆៅ', 810),
    item('BANANA', 'BANANA', 'Banana', 'ចេក', 6880),
    item('JACKFRUIT', 'JACKFRUIT', 'Jackfruit', 'ខ្នុរ', 5650),
    item('ORANGE', 'ORANGE', 'Orange', 'ក្រូចពោធិ៍សាត់', 3930),
    item('COCONUT', 'COCONUT', 'Coconut', 'ដូង', 9470),
    item('SUGARCANE', 'SUGARCANE', 'Sugarcane', 'អំពៅ', 14000),
    item('EGGPLANT', 'EGGPLANT', 'Eggplant', 'ត្រប់', 9320),
  ],
  usdRate: {
    low: 4084, high: 4084, middle: null, places: null, date: '2026-12-25', whereEn: null, whereKh: null,
    sourceEn: 'National Bank of Cambodia', sourceKh: 'ធនាគារជាតិនៃកម្ពុជា', url: 'https://www.tax.gov.kh/en/exchange-rate',
  },
};

/** The things a farmer can sell from this crop. The key is a crop code of the server or of a known crop. */
export const itemsOf = (numbers: CropNumbers, key: string) =>
  numbers.items.filter(({ crop }) => crop === (key.startsWith('RICE') ? 'RICE' : key));

const DAY_MS = 86_400_000;
/** After this many days without an update a price is no longer shown. */
export const MAX_PRICE_AGE_DAYS = 365;

export const daysSince = (date: string, now: number) => Math.max(0, Math.floor((now - Date.parse(`${date}T00:00:00+07:00`)) / DAY_MS));

export const recent = (value: NumberValue | null | undefined, now: number) =>
  value && daysSince(value.date, now) <= MAX_PRICE_AGE_DAYS ? value : null;
