'use client';
import { useLanguage } from '@/providers/LanguageProvider';
import { SolidCard } from '@/components/ui/SolidCard';

/** Plain answers to "is this real?" for each kind of data. */
export function WhatIsReal() {
  const { t } = useLanguage();
  const rows: [string, string, string][] = [
    [t.L('Place names and borders', 'ឈ្មោះទីកន្លែង និងព្រំដែន'), t.L('Real', 'ពិត'), t.L('Official 2025 lists and mapped borders', 'បញ្ជីផ្លូវការឆ្នាំ ២០២៥ និងព្រំដែនលើផែនទី')],
    [t.L('Last readings', 'លេខវាស់ចុងក្រោយ'), t.L('Real, but saved', 'ពិត តែបានរក្សាទុក'), t.L('One copy from DataEF, not live', 'ច្បាប់ចម្លងមួយពី DataEF មិនមែនផ្ទាល់')],
    [t.L('3-day forecast and warnings', 'ការព្យាករណ៍ ៣ ថ្ងៃ និងការព្រមាន'), t.L('Sample', 'គំរូ'), t.L('Made-up numbers that show how the site works', 'លេខប្រឌិតសម្រាប់បង្ហាញរបៀបដំណើរការ')],
    [t.L('Storm and heat drills', 'សមយុទ្ធព្យុះ និងកម្ដៅ'), t.L('Practice', 'ហាត់សម'), t.L('Always marked “Drill, not real”', 'មានសញ្ញា “សមយុទ្ធ មិនមែនពិត” ជានិច្ច')],
    [t.L('Telegram and CAP messages', 'សារ Telegram និង CAP'), t.L('Preview', 'មើលជាមុន'), t.L('Nothing is sent to anyone', 'មិនផ្ញើទៅអ្នកណាទេ')],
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
