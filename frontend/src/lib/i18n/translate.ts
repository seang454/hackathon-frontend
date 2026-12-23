import type { Bilingual, Lang } from '@/types/domain';

const KHMER_DIGITS = '០១២៣៤៥៦៧៨៩';
const WEEKDAY = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  kh: ['អាទិត្យ', 'ច័ន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហស្បតិ៍', 'សុក្រ', 'សៅរ៍'],
};
const WEEKDAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  kh: ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'],
};
const CONDITION_KH: Record<string, string> = {
  'sunny': 'មេឃស្រឡះ', 'clear': 'មេឃស្រឡះ', 'partly cloudy': 'មានពពកខ្លះ', 'cloudy': 'មានពពកច្រើន', 'overcast': 'មេឃស្រទំ',
  'mist': 'មានអ័ព្ទស្រាល', 'fog': 'មានអ័ព្ទ', 'patchy rain nearby': 'អាចមានភ្លៀងខ្លះៗ', 'patchy rain possible': 'អាចមានភ្លៀងខ្លះៗ',
  'light drizzle': 'ភ្លៀងរលឹមៗ', 'patchy light rain': 'ភ្លៀងតិចៗ', 'light rain': 'ភ្លៀងតិចៗ', 'light rain shower': 'ភ្លៀងតិចៗ',
  'moderate rain': 'ភ្លៀងល្មម', 'moderate rain at times': 'ភ្លៀងល្មមម្ដងម្កាល', 'heavy rain': 'ភ្លៀងខ្លាំង',
  'moderate or heavy rain shower': 'ភ្លៀងខ្លាំង', 'torrential rain shower': 'ភ្លៀងខ្លាំងណាស់',
  'thundery outbreaks possible': 'អាចមានផ្គររន្ទះ', 'thundery outbreaks in nearby': 'អាចមានផ្គររន្ទះ',
  'patchy light rain with thunder': 'ភ្លៀងតិចៗ និងផ្គររន្ទះ', 'moderate or heavy rain with thunder': 'ភ្លៀងខ្លាំង និងផ្គររន្ទះ',
};

export const DAY_WORDS = { en: ['today', 'tomorrow', 'the day after tomorrow'], kh: ['ថ្ងៃនេះ', 'ថ្ងៃស្អែក', 'ខានស្អែក'] } as const;
export const toKhmerDigits = (s: string | number) => String(s).replace(/\d/g, (d) => KHMER_DIGITS[Number(d)]);
export const capitalise = (s?: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
const parseDay = (iso: string) => new Date(`${iso}T00:00:00`);

/** Formatting helpers bound to one language. Khmer uses Khmer digits throughout. */
export function makeT(lang: Lang) {
  const kh = lang === 'kh';
  const digits = (s: string | number) => (kh ? toKhmerDigits(s) : String(s));
  const L = (en: string, khText: string) => (kh ? khText : en);
  const pick = (b: Bilingual | null | undefined) => (b ? (kh ? b.kh : b.en) : '');
  const num = (v: number | null | undefined, decimals = 0) =>
    v == null || Number.isNaN(v)
      ? '–'
      : digits(Number(v).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
  const date = (iso: string) => {
    const d = parseDay(iso);
    return kh
      ? `ថ្ងៃ${WEEKDAY.kh[d.getDay()]} ${digits(d.getDate())} ${MONTH.kh[d.getMonth()]}`
      : `${WEEKDAY.en[d.getDay()]} ${d.getDate()} ${MONTH.en[d.getMonth()]}`;
  };
  const weekday = (iso: string) => WEEKDAY[lang][parseDay(iso).getDay()];
  const dayMonth = (iso: string) => `${digits(parseDay(iso).getDate())} ${MONTH[lang][parseDay(iso).getMonth()]}`;
  const dateTime = (s: string) => {
    const m = String(s || '').match(/(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)/);
    if (!m) return s || '';
    const mo = Number(m[2]) - 1;
    return kh
      ? `${digits(Number(m[3]))} ${MONTH.kh[mo]} ${digits(m[1])} ម៉ោង ${digits(`${m[4]}:${m[5]}`)}`
      : `${Number(m[3])} ${MONTH.en[mo]} ${m[1]}, ${m[4]}:${m[5]}`;
  };
  const condition = (c: string) => (kh ? CONDITION_KH[c.trim().toLowerCase()] ?? c : c);
  const dayWord = (i: number) =>
    i < 0
      ? L('right now', 'ពេលនេះ')
      : i < DAY_WORDS[lang].length
        ? DAY_WORDS[lang][i]
        : L(`in ${i} days`, `${digits(i)} ថ្ងៃទៀត`);
  const dayHeading = (i: number, iso: string) =>
    i < 2
      ? capitalise(dayWord(i))
      : kh
        ? i === 2
          ? DAY_WORDS.kh[2]
          : `ថ្ងៃ${WEEKDAY.kh[parseDay(iso).getDay()]}`
        : WEEKDAY_LONG[parseDay(iso).getDay()];

  return {
    lang,
    kh,
    digits,
    L,
    pick,
    num,
    date,
    dayMonth,
    weekday,
    dateTime,
    condition,
    dayWord,
    dayHeading,
    unit: { mm: L('mm', 'ម.ម'), kmh: L('km/h', 'គ.ម/ម៉ោង'), million: L('M', 'លាន') },
  };
}

export type T = ReturnType<typeof makeT>;
