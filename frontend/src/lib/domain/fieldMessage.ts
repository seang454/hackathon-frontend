import type { Lang } from '@/types/domain';

/** The server refuses a longer question. */
export const MAX_AI_QUESTION = 1000;
export const MAX_OWN_QUESTION = 250;
const PHOTO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

export const photoAccepted = (file: { type: string; size: number }) =>
  PHOTO_TYPES.includes(file.type) && file.size > 0 && file.size <= MAX_PHOTO_BYTES;

export interface FieldQuestion {
  lang: Lang;
  place: string;
  crop: string;
  area: number;
  plantingDate: string;
  irrigated: boolean;
  own: string;
  hasPhoto: boolean;
}

/** The question for the AI. It forbids a harvest forecast and a verdict on the place, which no data here supports. */
export function fieldQuestion({ lang, place, crop, area, plantingDate, irrigated, own, hasPhoto }: FieldQuestion): string {
  const mine = own.trim().slice(0, MAX_OWN_QUESTION);
  const text =
    lang === 'kh'
      ? [
          mine && `សំណួររបស់ខ្ញុំ៖ ${mine}`,
          hasPhoto && 'សូមមើលរូបថតដំណាំរបស់ខ្ញុំ ហើយប្រាប់អ្វីដែលឃើញ និងអ្វីដែលមិនប្រាកដ។',
          `សូមពន្យល់ថាទិន្នន័យអាកាសធាតុ និងដីនៅ ${place} មានន័យយ៉ាងណាសម្រាប់ដំណាំ «${crop}» លើដី ${area} ហិកតា ដាំនៅថ្ងៃ ${plantingDate} ប្រើ${irrigated ? 'ទឹកភ្លៀង និងទឹកស្រោចស្រព' : 'ទឹកភ្លៀងប៉ុណ្ណោះ'}។ តើខ្ញុំគួរពិនិត្យអ្វីខ្លះនៅដីក្នុងសប្ដាហ៍នេះ? សូមប្រាប់ឲ្យច្បាស់ពេលខ្វះទិន្នន័យ។ កុំប៉ាន់ស្មានទិន្នផលជាតោន ហើយកុំកាត់សេចក្ដីថាទីតាំងនេះសមស្របសម្រាប់ដាំឬទេ។`,
        ]
      : [
          mine && `My question: ${mine}`,
          hasPhoto && 'Look at the photo of my crop. Say what you see and what you are not sure about.',
          `Explain what the weather and soil data at ${place} mean for "${crop}" on ${area} hectares planted on ${plantingDate} using ${irrigated ? 'rain and irrigation' : 'rain-fed only'}. What should I check in the field this week? Say clearly when data is missing. Do not estimate a harvest in tonnes and do not judge whether this place suits the crop.`,
        ];
  return text.filter(Boolean).join(' ').slice(0, MAX_AI_QUESTION);
}

/** Opens Telegram, where the farmer picks who gets the message. Income is never in it. */
export const telegramShareUrl = (pageUrl: string, text: string) =>
  `https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(text)}`;
