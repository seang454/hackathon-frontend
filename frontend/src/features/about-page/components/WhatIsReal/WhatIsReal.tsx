'use client';
import { useLanguage } from '@/providers/LanguageProvider';
import { SolidCard } from '@/components/ui/SolidCard';

/** Plain answers to "is this real?" for each kind of data. */
export function WhatIsReal() {
  const { t } = useLanguage();
  const rows: [string, string, string][] = [
    [t.L('Place names and borders', 'ឈ្មោះទីកន្លែង និងព្រំដែន'), t.L('Real', 'ពិត'), t.L('Official 2025 lists and mapped borders', 'បញ្ជីផ្លូវការឆ្នាំ ២០២៥ និងព្រំដែនលើផែនទី')],
    [t.L('Current province weather', 'អាកាសធាតុខេត្តបច្ចុប្បន្ន'), t.L('From a weather service', 'ពីសេវាអាកាសធាតុ'), t.L('One value for each province from DataEF (source: WeatherAPI.com)', 'តម្លៃមួយសម្រាប់ខេត្តនីមួយៗ ពី DataEF (ប្រភព៖ WeatherAPI.com)')],
    [t.L('7-day & hourly forecast', 'ការព្យាករណ៍ ៧ ថ្ងៃ និងតាមម៉ោង'), t.L('Live', 'ផ្ទាល់'), t.L('Open-Meteo weather, soil, and flood forecasts', 'ការព្យាករណ៍អាកាសធាតុ ដី និងទឹកជំនន់ Open-Meteo')],
    [t.L('AI Advisor', 'ជំនួយការ AI'), t.L('Live AI + RAG', 'AI ផ្ទាល់ + ឯកសារ'), t.L('Grounded in Cambodia agricultural PDFs and live weather', 'ផ្អែកលើឯកសារកសិកម្មកម្ពុជា និងអាកាសធាតុផ្ទាល់')],
    [t.L('Storm and heat drills', 'សមយុទ្ធព្យុះ និងកម្ដៅ'), t.L('Practice', 'ហាត់សម'), t.L('Always marked “Drill, not real”', 'មានសញ្ញា “សមយុទ្ធ មិនមែនពិត” ជានិច្ច')],
    [t.L('Telegram & email alerts', 'ការព្រមាន Telegram និងអ៊ីមែល'), t.L('Live', 'ផ្ទាល់'), t.L('Sent to users who connect their account', 'ផ្ញើជូនអ្នកប្រើប្រាស់ដែលបានភ្ជាប់គណនី')],
  ];
  return (
    <SolidCard title={t.L('What is real and what is not', 'អ្វីពិត និងអ្វីមិនពិត')}>
      <dl className="divide-y divide-hair">
        {rows.map(([what, answer, why]) => (
          <div key={what} className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-x-4 py-2.5 first:pt-0 last:pb-0">
            <dt className="text-[15px] font-medium leading-normal">{what}<span className="block text-[14px] font-normal text-fg2">{why}</span></dt>
            <dd className="text-[15px] font-semibold leading-normal">{answer}</dd>
          </div>
        ))}
      </dl>
    </SolidCard>
  );
}
