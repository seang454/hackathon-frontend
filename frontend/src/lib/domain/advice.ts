import type { Alert, Audience, Bilingual } from '@/types/domain';

export const AUDIENCES: Record<Audience, Bilingual> = {
  farmer: { en: 'Farmer', kh: 'កសិករ' },
  fisher: { en: 'Fisher', kh: 'អ្នកនេសាទ' },
  family: { en: 'Family', kh: 'គ្រួសារ' },
  school: { en: 'School', kh: 'សាលារៀន' },
};
export const AUDIENCE_ORDER: Audience[] = ['farmer', 'fisher', 'family', 'school'];

type Topic = 'rain' | 'heat' | 'wind' | 'air' | 'none';
type Tip = [kh: string, en: string];

const TIPS: Record<Audience, Partial<Record<Topic, Tip>> & { none: Tip }> = {
  farmer: {
    rain: ['កុំទាន់បាញ់ថ្នាំ ឬដាក់ជីមុនភ្លៀង ព្រោះទឹកភ្លៀងនឹងលាងអស់។ បើស្រូវទុំហើយ គួរច្រូតប្រមូលទុកក្នុងកន្លែងស្ងួត។ ពិនិត្យភ្លឺស្រែ និងប្រឡាយ ឲ្យទឹកហូរចេញបានល្អ។', 'Hold off on spraying or fertilizing before the rain, or it will wash away. If your rice is ripe, harvest it and keep it dry. Check field bunds and drains so water can flow out.'],
    heat: ['ស្រោចទឹកដំណាំនៅពេលព្រឹកព្រលឹម ឬពេលល្ងាច។ ទុកទឹក និងម្លប់ឲ្យគោក្របី។ ឈប់សម្រាកនៅពេលថ្ងៃត្រង់។', 'Water crops early in the morning or in the evening. Give cattle water and shade. Take a break at midday.'],
    wind: ['ចងទ្រុងសត្វ និងដំបូលជង្រុកឲ្យជាប់។ កុំបាញ់ថ្នាំពេលខ្យល់ខ្លាំង ព្រោះថ្នាំនឹងហើរទៅកន្លែងផ្សេង។', 'Tie down animal pens and granary roofs. Don’t spray in strong wind; it blows the chemical away.'],
    none: ['អាកាសធាតុល្អសម្រាប់ធ្វើស្រែចម្ការ។ បើត្រូវបាញ់ថ្នាំ គួរបាញ់នៅពេលព្រឹកដែលខ្យល់ស្ងប់។', 'Good weather for farm work. If you need to spray, do it in the calm morning.'],
  },
  fisher: {
    rain: ['កុំចេញនេសាទឆ្ងាយ ពេលមានភ្លៀងខ្លាំង។ ពាក់អាវពោងជានិច្ច ហើយប្រាប់គ្រួសារពីម៉ោងត្រឡប់មកវិញ។', 'Don’t fish far from shore in heavy rain. Always wear a life jacket and tell your family when you’ll be back.'],
    wind: ['កុំចេញទូក ពេលមានខ្យល់កន្ត្រាក់ខ្លាំង។ ចងទូកឲ្យជាប់នៅមាត់ច្រាំង។', 'Don’t take the boat out in strong gusts. Tie the boat firmly on shore.'],
    heat: ['ចេញនេសាទតាំងពីព្រឹកព្រលឹម ហើយយកទឹកផឹកទៅឲ្យបានគ្រប់គ្រាន់។', 'Go out early in the morning and bring enough drinking water.'],
    none: ['ល្អសម្រាប់ចេញនេសាទ។ ទោះយ៉ាងណា សូមពាក់អាវពោង ហើយប្រាប់គ្រួសារពីម៉ោងត្រឡប់មកវិញ។', 'Good conditions for fishing. Still wear a life jacket and tell your family when you’ll be back.'],
  },
  family: {
    rain: ['ត្រៀមពិល ថ្នាំពេទ្យ ទឹកស្អាត ហើយសាកថ្មទូរស័ព្ទឲ្យពេញ។ កុំឲ្យកូនៗលេងក្បែរទឹកហូរខ្លាំង។', 'Get a torch, medicine and clean water ready, and charge your phone. Keep children away from fast-flowing water.'],
    heat: ['ផឹកទឹកឲ្យបានញឹកញាប់ ទោះមិនស្រេកក៏ដោយ។ ជួយមើលចាស់ៗ និងកូនតូចៗក្នុងផ្ទះផង។', 'Drink water often, even if you’re not thirsty. Look after older people and small children at home.'],
    wind: ['ចងដំបូលផ្ទះ ហើយប្រមូលរបស់ស្រាលៗចូលក្នុងផ្ទះ។ ជៀសវាងឈរក្រោមដើមឈើធំ។', 'Tie down the roof and bring light things inside. Don’t stand under big trees.'],
    air: ['បិទបង្អួច ហើយពាក់ម៉ាស់ពេលចេញក្រៅ។', 'Close the windows and wear a mask when you go out.'],
    none: ['មិនមានហានិភ័យអាកាសធាតុអ្វីពិសេសទេ។ សូមតាមដានការព្រមានម្ដងទៀតនៅពេលល្ងាច។', 'No special weather risk. Check the warnings again this evening.'],
  },
  school: {
    rain: ['ពិនិត្យផ្លូវមកសាលា ហើយជូនដំណឹងមាតាបិតាឲ្យបានឆាប់ ប្រសិនបើត្រូវផ្អាកការសិក្សា។', 'Check the roads to school and tell parents early if classes need to stop.'],
    heat: ['ត្រៀមទឹកផឹកឲ្យសិស្ស ហើយប្ដូរសកម្មភាពក្រៅថ្នាក់មកពេលព្រឹកវិញ។', 'Have drinking water ready for students and move outdoor activities to the morning.'],
    wind: ['ពិនិត្យដំបូល និងមែកឈើជុំវិញសាលា។ ឲ្យសិស្សនៅក្នុងថ្នាក់ ពេលខ្យល់បក់ខ្លាំង។', 'Check roofs and branches around the school. Keep students inside during strong wind.'],
    none: ['អាកាសធាតុមិនរំខានដល់ការសិក្សាទេ។', 'The weather won’t disrupt classes.'],
  },
};

/** Practical advice for one audience, based on the most serious warning. */
export function adviceFor(top: Alert | undefined, audience: Audience): Bilingual {
  const topic: Topic = !top ? 'none' : top.type === 'chance' ? 'rain' : top.type === 'uv' ? 'heat' : top.type;
  const [kh, en] = TIPS[audience][topic] ?? TIPS[audience].none;
  return { kh, en };
}
