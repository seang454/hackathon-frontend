import Link from 'next/link';
import type { CSSProperties } from 'react';
import { IconChevronRight } from '@/components/ui/Icons';
import { useLanguage } from '@/providers/LanguageProvider';
import styles from './HarvestPreview.module.css';

export type HarvestEstimate = {
  plantingDate: string;
  water: 'rain' | 'irrigation';
  area: number;
  lowYield: number;
  highYield: number;
};

const riceStalks = Array.from({ length: 45 }, (_, index) => {
  const progress = index / 44;
  return {
    left: `${5 + progress * 90}%`,
    height: `${8 + Math.min(1, progress / 0.81) * 54 + (index % 5) * 2}%`,
    '--lean': `${(index % 7 - 3) * 2}deg`,
    color: progress > 0.8 ? '#bd8728' : progress < 0.25 ? '#85aa98' : '#3f8269',
  } as CSSProperties;
});

const DAY_MS = 86_400_000;

export function HarvestPreview({ estimate, fieldName, className }: {
  estimate: HarvestEstimate | null;
  fieldName: string;
  className: string;
}) {
  const { t, lang } = useLanguage();
  const day = new Intl.DateTimeFormat(lang === 'kh' ? 'km-KH-u-nu-khmr' : 'en-GB', {
    day: 'numeric', month: 'short', timeZone: 'UTC',
  });
  const planting = estimate ? Date.parse(`${estimate.plantingDate}T00:00:00Z`) : null;
  const milestones = [
    { title: t.L('Plant', 'ដាំដុះ'), days: 0 },
    { title: t.L('Flowering', 'ចេញផ្កា'), days: 85 },
    { title: t.L('Harvest', 'ប្រមូលផល'), days: 115 },
  ];
  const risks = [
    {
      title: t.L('Dry spell at flowering', 'រយៈពេលរាំងស្ងួតពេលចេញផ្កា'),
      detail: estimate?.water === 'rain'
        ? t.L('Flowering rice needs water. This field relies on rain.', 'ស្រូវពេលចេញផ្កាត្រូវការទឹក។ ដីនេះពឹងផ្អែកលើទឹកភ្លៀង។')
        : t.L('Flowering rice needs water. Irrigation can help during a dry spell.', 'ស្រូវពេលចេញផ្កាត្រូវការទឹក។ ការស្រោចស្រពអាចជួយពេលរាំងស្ងួត។'),
    },
    {
      title: t.L('Flood after planting', 'ទឹកជំនន់ក្រោយដាំដុះ'),
      detail: t.L('Young rice can be damaged if it stays under water for several days.', 'ស្រូវវ័យក្មេងអាចរងការខូចខាត បើលិចទឹកច្រើនថ្ងៃ។'),
    },
    {
      title: t.L('Rain near harvest', 'ភ្លៀងជិតពេលប្រមូលផល'),
      detail: t.L('Wet grain can spoil. A covered drying area can help protect it.', 'ស្រូវសើមអាចខូច។ កន្លែងហាលមានដំបូលអាចជួយការពារបាន។'),
    },
  ];

  return (
    <section aria-labelledby="harvest-title" className={className}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="harvest-title" className="text-lg font-semibold">{t.L('Expected harvest', 'ទិន្នផលរំពឹងទុក')}</h2>
        <p className="text-xs text-fg2">{t.L('Sample estimate', 'ការប៉ាន់ស្មានគំរូ')}</p>
      </header>
      <div aria-live="polite" className="mt-4">
        {estimate ? (
          <>
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
              <p className="text-5xl leading-none font-medium tracking-[-0.05em] tabular-nums sm:text-6xl">
                {t.num(estimate.lowYield * estimate.area, estimate.area < 0.1 ? 2 : 1)}–{t.num(estimate.highYield * estimate.area, estimate.area < 0.1 ? 2 : 1)}
              </p>
              <div>
                <p className="text-lg font-semibold">{t.L('tonnes of rice', 'តោនស្រូវ')}</p>
                <p className="text-sm text-fg2">
                  {t.num(estimate.lowYield, 1)}–{t.num(estimate.highYield, 1)} {t.L('tonnes from each hectare', 'តោនក្នុងមួយហិកតា')}
                </p>
              </div>
            </div>
            <p className="mt-2 text-xs text-fg2">{fieldName}</p>
          </>
        ) : (
          <p className="rounded-xl bg-well px-4 py-3 text-sm leading-relaxed text-fg2">
            {t.L('Fill in your field details and select Estimate yield to see a sample harvest range.', 'បំពេញព័ត៌មានដីដាំដុះ រួចជ្រើស ប៉ាន់ស្មានទិន្នផល ដើម្បីមើលជួរទិន្នផលគំរូ។')}
          </p>
        )}
      </div>

      <figure className="mt-5">
        <div className={styles.field} data-empty={estimate ? undefined : ''} aria-hidden="true">
          <div className={styles.water} />
          {riceStalks.map((style, index) => <span key={index} className={styles.stalk} style={style} />)}
        </div>
        <figcaption>
          <ol className="mt-3 flex justify-between gap-2 text-xs sm:text-sm">
            {milestones.map(({ title, days }) => (
              <li key={title} className="last:text-right">
                <span className="block text-fg2">{title}</span>
                {planting !== null && <span className="mt-0.5 block font-medium">{day.format(planting + days * DAY_MS)}</span>}
              </li>
            ))}
          </ol>
        </figcaption>
      </figure>

      {estimate && (
        <div className="mt-5">
          <h3 className="font-semibold">{t.L('What could change it', 'កត្តាដែលអាចប៉ះពាល់ទិន្នផល')}</h3>
          <dl className="mt-2 divide-y divide-hair border-y border-hair">
            {risks.map(({ title, detail }) => (
              <div key={title} className="grid gap-1 py-2.5 text-sm sm:grid-cols-[minmax(120px,0.55fr)_1fr] sm:gap-3">
                <dt className="font-medium">{title}</dt>
                <dd className="text-fg2">{detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      <footer className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="max-w-md text-xs leading-relaxed text-fg2">
          {t.L('The prototype uses illustrative yields and crop-stage dates. Province is shown for context.', 'គំរូនេះប្រើតួលេខទិន្នផល និងកាលបរិច្ឆេទដំណាក់កាលសន្មត។ ខេត្តបង្ហាញជាព័ត៌មានបន្ថែម។')}
        </p>
        <Link href="/advice" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent">
          {t.L('Advice for farmers', 'ដំបូន្មានសម្រាប់កសិករ')}
          <IconChevronRight size={16} aria-hidden="true" />
        </Link>
      </footer>
    </section>
  );
}
