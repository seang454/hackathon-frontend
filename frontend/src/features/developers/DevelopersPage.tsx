'use client';

import { PageHeader } from '@/components/layout/PageHeader';
import { SolidCard } from '@/components/ui/SolidCard';
import { env } from '@/config/env';
import { useLanguage } from '@/providers/LanguageProvider';
import { ApiKeys } from './ApiKeys';

const BASE = `${env.apiUrl.startsWith('http') ? env.apiUrl : `http://localhost:3000${env.apiUrl}`}/open`;

const ADDRESSES = [
  { path: '/provinces', en: 'All 25 provinces and their codes', kh: 'ខេត្តទាំង ២៥ និងលេខកូដ' },
  { path: '/locations/search?q=Siem%20Reap', en: 'Find a place and its code', kh: 'ស្វែងរកទីតាំង និងលេខកូដ' },
  { path: '/locations/17', en: 'One place by its code', kh: 'ទីតាំងមួយ តាមលេខកូដ' },
  { path: '/weather/current?code=17', en: 'Weather now', kh: 'អាកាសធាតុឥឡូវនេះ' },
  { path: '/weather/forecast?code=17', en: '7-day forecast, daily and hourly', kh: 'ការព្យាករណ៍ ៧ ថ្ងៃ តាមថ្ងៃ និងតាមម៉ោង' },
];

const ANSWERS = [
  { code: '401', en: 'The key is missing, wrong or deleted.', kh: 'គ្មានសោ សោខុស ឬត្រូវបានលុប។' },
  { code: '403', en: 'The plan has ended or has no API access.', kh: 'គម្រោងផុតកំណត់ ឬមិនរួមបញ្ចូល API។' },
  { code: '404', en: 'No place has this code.', kh: 'គ្មានទីតាំងដែលមានលេខកូដនេះទេ។' },
  { code: '429', en: 'Too many requests. Wait a minute, or until tomorrow if the daily limit is used up.', kh: 'សំណើច្រើនពេក។ សូមរង់ចាំមួយនាទី ឬដល់ថ្ងៃស្អែក បើអស់ចំនួនប្រចាំថ្ងៃ។' },
  { code: '503', en: 'The weather source is not answering. Try again later.', kh: 'ប្រភពទិន្នន័យមិនឆ្លើយតប។ សូមសាកម្ដងទៀតពេលក្រោយ។' },
];

const code = 'block overflow-x-auto whitespace-pre rounded-xl bg-well p-3.5 font-mono text-[13px] leading-relaxed text-fg';

/** How to read the weather data from another system, and the signed-in person's keys. */
export function DevelopersPage() {
  const { t } = useLanguage();
  return (
    <>
      <PageHeader title={t.L('Developer API', 'API សម្រាប់អ្នកអភិវឌ្ឍន៍')}>
        {t.L('Read weather and forecasts from your own system.', 'អានអាកាសធាតុ និងការព្យាករណ៍ ពីប្រព័ន្ធរបស់អ្នក។')}
      </PageHeader>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-5">
        <div className="grid min-w-0 grid-cols-1 content-start gap-3 lg:gap-5">
          <ApiKeys />
          <SolidCard title={t.L('Limits', 'ដែនកំណត់')}>
            <ul className="list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed">
              <li>{t.L('60 requests a minute for one account.', '៦០ សំណើក្នុងមួយនាទី សម្រាប់គណនីមួយ។')}</li>
              <li>{t.L('The daily limit is shared by all your keys. It starts again at midnight, Cambodia time.', 'ចំនួនប្រចាំថ្ងៃប្រើរួមគ្នាសម្រាប់សោទាំងអស់។ វាចាប់ផ្ដើមឡើងវិញនៅពាក់កណ្ដាលអធ្រាត្រ ម៉ោងកម្ពុជា។')}</li>
              <li>{t.L('Each answer has X-Daily-Remaining, the number of requests left today.', 'ចម្លើយនីមួយៗមាន X-Daily-Remaining គឺចំនួនសំណើដែលនៅសល់ថ្ងៃនេះ។')}</li>
            </ul>
          </SolidCard>
        </div>
        <div className="grid min-w-0 grid-cols-1 content-start gap-3 lg:gap-5">
          <SolidCard title={t.L('How to use your key', 'របៀបប្រើសោ')}>
            <p className="mb-2 text-[14px] leading-relaxed">
              {t.L('Send your key in the X-Api-Key header. Never put it in a web address, a website or a phone app, because other people could read it.', 'ផ្ញើសោក្នុង header ឈ្មោះ X-Api-Key។ កុំដាក់វាក្នុងអាសយដ្ឋានវេបសាយ គេហទំព័រ ឬកម្មវិធីទូរស័ព្ទ ព្រោះអ្នកដទៃអាចអានបាន។')}
            </p>
            <code tabIndex={0} className={code}>{`curl -H "X-Api-Key: YOUR_KEY" \\\n  "${BASE}/weather/current?code=17"`}</code>
          </SolidCard>
          <SolidCard title={t.L('Addresses', 'អាសយដ្ឋាន')} note="GET · JSON">
            <p className="mb-2 break-all font-mono text-[13px] text-fg2">{BASE}</p>
            <dl className="space-y-3">
              {ADDRESSES.map((a) => (
                <div key={a.path}>
                  <dt className="break-all font-mono text-[13.5px]">{a.path}</dt>
                  <dd className="text-[13.5px] leading-relaxed text-fg2">{t.L(a.en, a.kh)}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-[13.5px] leading-relaxed text-fg2">
              {t.L('Check "stale" and "source" in each answer. When "stale" is true, the data is old. Forecasts are not official warnings.', 'សូមពិនិត្យ "stale" និង "source" ក្នុងចម្លើយនីមួយៗ។ បើ "stale" ជា true ទិន្នន័យនោះចាស់ហើយ។ ការព្យាករណ៍មិនមែនជាការព្រមានផ្លូវការទេ។')}
            </p>
            <p className="mt-2 text-[13.5px] leading-relaxed text-fg2">
              {t.L('Forecasts come from Open-Meteo (CC BY 4.0). Show their name and a link where you use this data:', 'ការព្យាករណ៍មកពី Open-Meteo (CC BY 4.0)។ សូមបង្ហាញឈ្មោះ និងតំណរបស់គេ នៅកន្លែងដែលអ្នកប្រើទិន្នន័យនេះ៖')}{' '}
              <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="text-accent hover:underline">open-meteo.com</a>
            </p>
          </SolidCard>
          <SolidCard title={t.L('When it does not work', 'នៅពេលវាមិនដំណើរការ')}>
            <dl className="space-y-2 text-[14px] leading-relaxed">
              {ANSWERS.map((a) => (
                <div key={a.code} className="flex gap-3">
                  <dt className="shrink-0 font-mono font-medium">{a.code}</dt>
                  <dd>{t.L(a.en, a.kh)}</dd>
                </div>
              ))}
            </dl>
          </SolidCard>
        </div>
      </div>
    </>
  );
}
