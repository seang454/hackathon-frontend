import type { Bilingual } from '@/types/domain';

/**
 * Average harvests in Cambodia for crops without a farm profile. Each number was read in its source.
 * The AI gets the same numbers from AiAdvisorService in the backend: change both together.
 * Left out on purpose: rubber (the survey and FAO differ by almost two times, probably wet and dry rubber),
 * and every FAO number with the flag E, because those estimates are up to twice the national survey.
 */
export const SURVEY = {
  label: {
    en: 'Cambodia Agriculture Survey 2024, National Institute of Statistics (harvests July 2023 to June 2024)',
    kh: 'អង្កេតកសិកម្មកម្ពុជា ឆ្នាំ២០២៤ វិទ្យាស្ថានជាតិស្ថិតិ (ការប្រមូលផលពីខែកក្កដា ២០២៣ ដល់ខែមិថុនា ២០២៤)',
  },
  url: 'https://nis.gov.kh/nis/CAS/2024/Cambodia_Agriculture_Survey_2024.pdf',
};
/** The survey does not say if this is grain or whole cobs, so it is never multiplied with a price. */
export const UNCLEAR_CORN_KG_PER_HA = 5720;
const FAO = {
  label: { en: 'FAO, FAOSTAT, Cambodia 2024 (licence CC BY 4.0)', kh: 'FAO, FAOSTAT កម្ពុជា ឆ្នាំ២០២៤ (អាជ្ញាបណ្ណ CC BY 4.0)' },
  url: 'https://www.fao.org/faostat/en/#data/QCL',
};

export interface KnownCrop {
  key: string;
  name: Bilingual;
  /** Lower case. Khmer has no spaces between words, so those are found inside a longer name. */
  words: string[];
  kgPerHa: number;
  source: typeof SURVEY;
  /** The average counts only land that was harvested, and a new tree gives nothing for years. */
  tree?: boolean;
}

export const KNOWN_CROPS: KnownCrop[] = [
  { key: 'MANGO', name: { en: 'Mango', kh: 'ស្វាយ' }, words: ['mango', 'mangoes', 'ស្វាយ'], kgPerHa: 6560, source: SURVEY, tree: true },
  { key: 'CASHEW', name: { en: 'Cashew', kh: 'ស្វាយចន្ទី' }, words: ['cashew', 'ចន្ទី'], kgPerHa: 810, source: SURVEY, tree: true },
  { key: 'BANANA', name: { en: 'Banana', kh: 'ចេក' }, words: ['banana', 'ចេក'], kgPerHa: 6880, source: SURVEY },
  { key: 'JACKFRUIT', name: { en: 'Jackfruit', kh: 'ខ្នុរ' }, words: ['jackfruit', 'ខ្នុរ'], kgPerHa: 5650, source: SURVEY, tree: true },
  { key: 'ORANGE', name: { en: 'Orange', kh: 'ក្រូចពោធិ៍សាត់' }, words: ['orange', 'ក្រូចពោធិ៍សាត់'], kgPerHa: 3930, source: SURVEY, tree: true },
  { key: 'COCONUT', name: { en: 'Coconut', kh: 'ដូង' }, words: ['coconut', 'ដូង'], kgPerHa: 9470, source: SURVEY, tree: true },
  { key: 'SUGARCANE', name: { en: 'Sugarcane', kh: 'អំពៅ' }, words: ['sugarcane', 'sugar cane', 'អំពៅ'], kgPerHa: 14000, source: SURVEY },
  { key: 'EGGPLANT', name: { en: 'Eggplant', kh: 'ត្រប់' }, words: ['eggplant', 'aubergine', 'ត្រប់'], kgPerHa: 9320, source: SURVEY },
  { key: 'SOYBEAN', name: { en: 'Soybean', kh: 'សណ្ដែកសៀង' }, words: ['soybean', 'soya bean', 'soy bean', 'soy', 'សណ្ដែកសៀង'], kgPerHa: 1457, source: FAO },
  { key: 'PEANUT', name: { en: 'Peanut (in shell)', kh: 'សណ្ដែកដី (ទាំងសំបក)' }, words: ['peanut', 'groundnut', 'សណ្ដែកដី'], kgPerHa: 1200, source: FAO },
  { key: 'SESAME', name: { en: 'Sesame', kh: 'ល្ង' }, words: ['sesame', 'ល្ង'], kgPerHa: 769, source: FAO },
];

/** Names that hold one of the words above but are another plant. */
const OTHER_PLANTS = ['ដូងប្រេង', 'ត្រប់បារាំង'];

/** The crop a farmer typed or picked, or null when we have no average for it. */
export function knownCrop(crop: { code: string; nameEn: string }): KnownCrop | null {
  if (crop.code !== 'CUSTOM') return null;
  // សណ្តែក and សណ្ដែក look the same on the screen and are both used.
  const name = crop.nameEn.toLowerCase().replaceAll('\u17d2\u178f', '\u17d2\u178a');
  if (OTHER_PLANTS.some((plant) => name.includes(plant))) return null;
  const found = KNOWN_CROPS.flatMap((c) => c.words.filter((w) => mentions(name, w)).map((w) => ({ c, length: w.length })));
  // Cashew (ស្វាយចន្ទី) holds the word mango (ស្វាយ).
  if (found.some(({ c }) => c.key === 'CASHEW')) return KNOWN_CROPS.find((c) => c.key === 'CASHEW')!;
  return found.sort((a, b) => b.length - a.length)[0]?.c ?? null;
}

const mentions = (name: string, word: string) =>
  /[\u1780-\u17ff]/.test(word) ? name.includes(word.replaceAll('\u17d2\u178f', '\u17d2\u178a')) : new RegExp(`(?<![a-z])${word}s?(?![a-z])`).test(name);

/** Trees younger than this get no harvest filled in. Older ones may still give little, which the page says. */
const YOUNG_TREE_YEARS = 3;
export const isYoungTree = (crop: KnownCrop | null, plantingDate: string, now: number) =>
  Boolean(crop?.tree) && now - Date.parse(`${plantingDate}T00:00:00+07:00`) < YOUNG_TREE_YEARS * 365.25 * 86_400_000;
