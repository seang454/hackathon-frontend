import type { Bilingual } from '@/types/domain';

export interface KnownCrop {
  key: string;
  name: Bilingual;
  /** Lower case. Khmer has no spaces between words, so those are found inside a longer name. */
  words: string[];
  /** The average counts only land that was harvested, and a new tree gives nothing for years. */
  tree?: boolean;
}

/** Crops without a farm profile that have numbers of their own in the database. The key is the crop code there. */
export const KNOWN_CROPS: KnownCrop[] = [
  { key: 'MANGO', name: { en: 'Mango', kh: 'ស្វាយ' }, words: ['mango', 'mangoes', 'ស្វាយ'], tree: true },
  { key: 'CASHEW', name: { en: 'Cashew', kh: 'ស្វាយចន្ទី' }, words: ['cashew', 'ចន្ទី'], tree: true },
  { key: 'BANANA', name: { en: 'Banana', kh: 'ចេក' }, words: ['banana', 'ចេក'] },
  { key: 'JACKFRUIT', name: { en: 'Jackfruit', kh: 'ខ្នុរ' }, words: ['jackfruit', 'ខ្នុរ'], tree: true },
  { key: 'ORANGE', name: { en: 'Orange', kh: 'ក្រូចពោធិ៍សាត់' }, words: ['orange', 'ក្រូចពោធិ៍សាត់'], tree: true },
  { key: 'COCONUT', name: { en: 'Coconut', kh: 'ដូង' }, words: ['coconut', 'ដូង'], tree: true },
  { key: 'SUGARCANE', name: { en: 'Sugarcane', kh: 'អំពៅ' }, words: ['sugarcane', 'sugar cane', 'អំពៅ'] },
  { key: 'EGGPLANT', name: { en: 'Eggplant', kh: 'ត្រប់' }, words: ['eggplant', 'aubergine', 'ត្រប់'] },
  { key: 'SOYBEAN', name: { en: 'Soybean', kh: 'សណ្ដែកសៀង' }, words: ['soybean', 'soya bean', 'soy bean', 'soy', 'សណ្ដែកសៀង'] },
  { key: 'PEANUT', name: { en: 'Peanut (in shell)', kh: 'សណ្ដែកដី (ទាំងសំបក)' }, words: ['peanut', 'groundnut', 'សណ្ដែកដី'] },
  { key: 'SESAME', name: { en: 'Sesame', kh: 'ល្ង' }, words: ['sesame', 'ល្ង'] },
];

/** Names that hold one of the words above but are another plant. */
const OTHER_PLANTS = ['ដូងប្រេង', 'ត្រប់បារាំង'];

/** The crop a farmer typed or picked, or null when we have no numbers for it. */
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
