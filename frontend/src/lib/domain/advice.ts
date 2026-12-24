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

/** `none` only means that no limit was passed. It must never say that conditions are good or safe. */
const TIPS: Record<Audience, Partial<Record<Topic, Tip>> & { none: Tip }> = {
  farmer: {
    rain: ['កុំទាន់បាញ់ថ្នាំ ឬដាក់ជីមុនភ្លៀង ព្រោះទឹកភ្លៀងនឹងលាងអស់។ បើស្រូវទុំហើយ គួរច្រូតមុនភ្លៀងធ្លាក់ ហើយទុកក្នុងកន្លែងស្ងួត។ ពិនិត្យភ្លឺស្រែ និងប្រឡាយឲ្យបានមុន ហើយកុំនៅក្នុងស្រែ ពេលមានផ្គររន្ទះ ឬខ្យល់ខ្លាំង។', 'Hold off on spraying or fertilizing before the rain, or it will wash away. If your rice is ripe, harvest it before the rain starts and keep it dry. Check field bunds and drains early, and stay out of the fields in lightning or strong wind.'],
    heat: ['ស្រោចទឹកដំណាំនៅពេលព្រឹកព្រលឹម ឬពេលល្ងាច។ ទុកទឹក និងម្លប់ឲ្យគោក្របី។ ឈប់សម្រាកនៅពេលថ្ងៃត្រង់។', 'Water crops early in the morning or in the evening. Give cattle water and shade. Take a break at midday.'],
    wind: ['ចងទ្រុងសត្វ និងដំបូលជង្រុកឲ្យជាប់។ កុំបាញ់ថ្នាំពេលខ្យល់ខ្លាំង ព្រោះថ្នាំនឹងហើរទៅកន្លែងផ្សេង។', 'Tie down animal pens and granary roofs. Don’t spray in strong wind; it blows the chemical away.'],
    none: ['គ្មានអ្វីលើសកម្រិតពិនិត្យរបស់យើងទេ។ សូមមើលខ្យល់ និងភ្លៀងម្ដងទៀត មុនពេលបាញ់ថ្នាំ។', 'Nothing passed the limits we check. Look at the wind and rain forecast again before spraying.'],
  },
  fisher: {
    rain: ['កុំចេញនេសាទឆ្ងាយ ពេលមានភ្លៀងខ្លាំង។ ពាក់អាវពោងជានិច្ច ហើយប្រាប់គ្រួសារពីម៉ោងត្រឡប់មកវិញ។', 'Don’t fish far from shore in heavy rain. Always wear a life jacket and tell your family when you’ll be back.'],
    wind: ['កុំចេញទូក ពេលមានខ្យល់កន្ត្រាក់ខ្លាំង។ ចងទូកឲ្យជាប់នៅមាត់ច្រាំង។', 'Don’t take the boat out in strong gusts. Tie the boat firmly on shore.'],
    heat: ['បើចេញនេសាទ សូមជៀសវាងកម្ដៅថ្ងៃត្រង់ ហើយយកទឹកផឹកទៅឲ្យបានគ្រប់គ្រាន់។ យើងមិនបានពិនិត្យរលកសមុទ្រទេ។', 'If you go out, avoid the midday heat and bring enough drinking water. We did not check waves.'],
    none: ['គ្មានអ្វីលើសកម្រិតពិនិត្យទេ។ យើងមិនបានពិនិត្យរលកសមុទ្រទេ។ មុនចេញទូក សូមសួរព័ត៌មានសមុទ្រ និងអាជ្ញាធរមូលដ្ឋាន។ ពាក់អាវពោងជានិច្ច។', 'Nothing passed the limits we check, but we did not check waves. Check the sea forecast and ask local authorities before going out. Always wear a life jacket.'],
  },
  family: {
    rain: ['ត្រៀមពិល ថ្នាំពេទ្យ ទឹកស្អាត ហើយសាកថ្មទូរស័ព្ទឲ្យពេញ។ កុំឲ្យកូនៗលេងក្បែរទឹកហូរខ្លាំង។', 'Get a torch, medicine and clean water ready, and charge your phone. Keep children away from fast-flowing water.'],
    heat: ['ផឹកទឹកឲ្យបានញឹកញាប់ ទោះមិនស្រេកក៏ដោយ។ ជួយមើលចាស់ៗ និងកូនតូចៗក្នុងផ្ទះផង។', 'Drink water often, even if you’re not thirsty. Look after older people and small children at home.'],
    wind: ['ចងដំបូលផ្ទះ ហើយប្រមូលរបស់ស្រាលៗចូលក្នុងផ្ទះ។ ជៀសវាងឈរក្រោមដើមឈើធំ។', 'Tie down the roof and bring light things inside. Don’t stand under big trees.'],
    air: ['បិទបង្អួច ហើយពាក់ម៉ាស់ពេលចេញក្រៅ។', 'Close the windows and wear a mask when you go out.'],
    none: ['ការពិនិត្យរបស់យើងមិនឃើញអ្វីលើសកម្រិតទេ។ សូមមើលការព្រមានម្ដងទៀតនៅពេលល្ងាច។', 'Nothing passed the limits we check. Look at the warnings again this evening.'],
  },
  school: {
    rain: ['ពិនិត្យផ្លូវមកសាលា ហើយជូនដំណឹងមាតាបិតាឲ្យបានឆាប់ ប្រសិនបើត្រូវផ្អាកការសិក្សា។', 'Check the roads to school and tell parents early if classes need to stop.'],
    heat: ['ត្រៀមទឹកផឹកឲ្យសិស្ស ហើយប្ដូរសកម្មភាពក្រៅថ្នាក់មកពេលព្រឹកវិញ។', 'Have drinking water ready for students and move outdoor activities to the morning.'],
    wind: ['ពិនិត្យដំបូល និងមែកឈើជុំវិញសាលា។ ឲ្យសិស្សនៅក្នុងថ្នាក់ ពេលខ្យល់បក់ខ្លាំង។', 'Check roofs and branches around the school. Keep students inside during strong wind.'],
    none: ['ការពិនិត្យរបស់យើងមិនឃើញអ្វីលើសកម្រិតទេ។ សូមមើលការព្រមានម្ដងទៀត មុនសិស្សធ្វើដំណើរ។', 'Nothing passed the limits we check. Look at the warnings again before students travel.'],
  },
};

type Urgent = 'storm' | 'heat' | 'air';

/** Danger today (be prepared or take action). Personal safety comes first: never crops, boats, nets or lessons. */
const SAFETY: Record<Audience, Record<Urgent, Tip>> = {
  farmer: {
    storm: ['សូមនៅក្នុងផ្ទះ ឲ្យឆ្ងាយពីដើមឈើ និងខ្សែភ្លើង។ កុំទៅស្រែ ហើយកុំធ្វើការក្បែរទឹក រហូតដល់ព្យុះស្ងប់។ ដំណាំ និងសម្ភារៈអាចរង់ចាំបាន។', 'Stay indoors, away from trees and power lines. Do not go to the fields or work near water until the storm has passed. Crops and tools can wait.'],
    heat: ['កុំធ្វើការក្រោមកម្ដៅថ្ងៃ ចាប់ពីម៉ោង ១០ ព្រឹក ដល់ ៤ រសៀល។ សម្រាកក្នុងម្លប់ ហើយផឹកទឹកឲ្យញឹកញាប់។ បើនរណាម្នាក់វង្វេងស្មារតី ឬដួលសន្លប់ សូមធ្វើឲ្យត្រជាក់ដោយទឹក ហើយហៅគ្រូពេទ្យភ្លាម។', 'Do not work in the sun from 10 am to 4 pm. Rest in the shade and drink water often. If someone is confused or faints, cool them with water and get medical help at once.'],
    air: ['កាត់បន្ថយការងារក្រៅផ្ទះ ហើយពាក់ម៉ាស់។ កុំដុតចំបើង ឬសំរាម។ បើពិបាកដកដង្ហើម សូមទៅជួបគ្រូពេទ្យ។', 'Cut down outdoor work and wear a mask. Do not burn straw or rubbish. If breathing is hard, see a health worker.'],
  },
  fisher: {
    storm: ['កុំចេញទៅលើទឹក។ បើកំពុងនៅលើទឹក សូមចូលច្រាំងដែលនៅជិតបំផុតឥឡូវនេះ។ ទុកទូក និងសំណាញ់ចោល ហើយរកជ្រកក្នុងអគាររឹងមាំ។', 'Do not go out on the water. If you are out, head for the nearest shore now. Leave the boat and nets, and shelter in a strong building.'],
    heat: ['កុំចេញនេសាទនៅពេលថ្ងៃក្ដៅ ចាប់ពីម៉ោង ១០ ព្រឹក ដល់ ៤ រសៀល។ នៅក្នុងម្លប់ ហើយផឹកទឹកឲ្យញឹកញាប់។ បើវិលមុខ ឬឈឺក្បាល សូមចូលច្រាំងភ្លាម។', 'Do not fish in the hot part of the day, 10 am to 4 pm. Stay in the shade and drink water often. If you feel dizzy or have a headache, come ashore at once.'],
    air: ['កាត់បន្ថយពេលវេលានៅខាងក្រៅ ហើយពាក់ម៉ាស់។ បើមើលមិនឃើញច្បាស់ កុំចេញទូក។', 'Spend less time outside and wear a mask. If you can’t see clearly, do not take the boat out.'],
  },
  family: {
    storm: ['សូមនៅក្នុងផ្ទះ ឲ្យឆ្ងាយពីបង្អួច។ កុំឲ្យកូនៗនៅក្បែរទឹក ឬលូ។ បើទឹកឡើង សូមទៅកន្លែងខ្ពស់ភ្លាម ហើយកុំដើរកាត់ទឹកហូរ។', 'Stay indoors, away from windows. Keep children away from water and drains. If water rises, go to higher ground at once and never walk through flowing water.'],
    heat: ['នៅកន្លែងត្រជាក់ ហើយផឹកទឹកឲ្យញឹកញាប់។ ពិនិត្យមើលចាស់ៗ និងកូនតូចៗរាល់ម៉ោង។ បើនរណាម្នាក់វង្វេងស្មារតី ឬដួលសន្លប់ សូមធ្វើឲ្យត្រជាក់ដោយទឹក ហើយហៅគ្រូពេទ្យភ្លាម។', 'Stay somewhere cool and drink water often. Check on older people and small children every hour. If someone is confused or faints, cool them with water and get medical help at once.'],
    air: ['នៅក្នុងផ្ទះ បិទបង្អួច ហើយពាក់ម៉ាស់ពេលត្រូវចេញក្រៅ។ បើកុមារ ឬមនុស្សចាស់ពិបាកដកដង្ហើម សូមទៅជួបគ្រូពេទ្យ។', 'Stay indoors, close the windows, and wear a mask if you must go out. If a child or older person has trouble breathing, see a health worker.'],
  },
  school: {
    storm: ['ឲ្យសិស្សនៅក្នុងអគាររឹងមាំ ឲ្យឆ្ងាយពីបង្អួច និងដើមឈើ។ កុំឲ្យសិស្សទៅផ្ទះក្នុងព្យុះ ឬឆ្លងទឹកជំនន់។ ទូរស័ព្ទប្រាប់មាតាបិតា ហើយរង់ចាំរហូតដល់មានសុវត្ថិភាព។', 'Keep students in a strong building, away from windows and trees. Do not send them home in the storm or through floodwater. Phone parents and wait until it is safe.'],
    heat: ['ផ្អាកសកម្មភាពក្រៅថ្នាក់ទាំងអស់។ ឲ្យសិស្សនៅក្នុងម្លប់ និងផឹកទឹកឲ្យញឹកញាប់។ បើសិស្សវិលមុខ ឬដួលសន្លប់ សូមធ្វើឲ្យត្រជាក់ដោយទឹក ហើយហៅគ្រូពេទ្យភ្លាម។', 'Stop all outdoor activities. Keep students in the shade and have them drink water often. If a student is dizzy or faints, cool them with water and get medical help at once.'],
    air: ['ផ្អាកកីឡា និងសកម្មភាពក្រៅថ្នាក់។ បិទបង្អួច ហើយឲ្យសិស្សពាក់ម៉ាស់ពេលនៅខាងក្រៅ។', 'Stop sports and outdoor activities. Close the windows, and have students wear masks outside.'],
  },
};

const DANGER = (a: Alert) => a.level === 'orange' || a.level === 'red';
const urgentTopic = (a: Alert): Urgent =>
  a.type === 'heat' || a.type === 'uv' ? 'heat' : a.type === 'air' ? 'air' : 'storm';

/** The alert that advice should answer: danger today beats something worse in two days. */
export const adviceAlert = (alerts: Alert[]): Alert | undefined => alerts.find((a) => a.day === 0 && DANGER(a)) ?? alerts[0];

/** Practical advice for one audience. If there is danger today, it is about keeping people safe and nothing else. */
export function adviceFor(top: Alert | undefined, audience: Audience): Bilingual {
  if (top && top.day === 0 && DANGER(top)) {
    const [kh, en] = SAFETY[audience][urgentTopic(top)];
    return { kh, en };
  }
  const topic: Topic = !top ? 'none' : top.type === 'chance' ? 'rain' : top.type === 'uv' ? 'heat' : top.type;
  // Bad air has no everyday tip for some groups. "Nothing passed" would be wrong, so use the safety tip.
  const [kh, en] = TIPS[audience][topic] ?? (topic === 'air' ? SAFETY[audience].air : TIPS[audience].none);
  return { kh, en };
}
