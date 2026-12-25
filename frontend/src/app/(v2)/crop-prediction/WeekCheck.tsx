import type { ReactNode } from 'react';
import { LoadingLines, MissingNote } from '@/components/ui/SolidCard';
import type { Resource } from '@/hooks/useResource';
import type { WeekFacts } from '@/lib/domain/fieldFacts';
import { useLanguage } from '@/providers/LanguageProvider';

export interface FloodRisk {
  riskLevel: string;
  adviceEn: string;
  adviceKh: string;
}

/** Unknown is a neutral state of its own, and "low" is never green: neither is an all-clear. */
const FLOOD: Record<string, { en: string; kh: string; tone: string }> = {
  LOW: { en: 'No unusually high river flow in the model', kh: 'ម៉ូដែលមិនបង្ហាញលំហូរទន្លេខ្ពស់ខុសធម្មតាទេ', tone: '' },
  MODERATE: { en: 'High river flow in the model', kh: 'ម៉ូដែលបង្ហាញលំហូរទន្លេខ្ពស់', tone: 'orange' },
  HIGH: { en: 'Unusually high river flow in the model', kh: 'ម៉ូដែលបង្ហាញលំហូរទន្លេខ្ពស់ខុសធម្មតា', tone: 'red' },
};

interface Props {
  /** Undefined while loading, null when there is no fresh forecast. */
  week: WeekFacts | null | undefined;
  onRetry: () => void;
  flood: Resource<FloodRisk>;
  area: number;
  /** Upper temperature of the crop profile. Left out for a crop we have no profile for. */
  cropMaxC?: number;
  isRice: boolean;
}

export function WeekCheck({ week, onRetry, flood, area, cropMaxC, isRice }: Props) {
  const { t, lang } = useLanguage();
  const ha = t.num(area, Number.isInteger(area) ? 0 : 2);
  const mm = (n: number | null) => (n === null ? '–' : `${t.num(n, 1)} ${t.unit.mm}`);
  const unknown = t.L('Not known', 'មិនដឹង');
  const level = flood.fresh ? FLOOD[flood.data!.riskLevel] : undefined;

  const gap = week && week.rainMm !== null && week.et0Mm !== null ? week.et0Mm - week.rainMm : null;
  const perHa = gap === null ? 0 : Math.abs(gap) * 10; // 1 mm of water on 1 hectare is 10 m³
  const hotDays = week && week.hottest && cropMaxC !== undefined ? week.days.filter((d) => (d.maxTempC ?? 0) > cropMaxC).length : null;

  return (
    <section aria-labelledby="week-check-title">
      <h3 id="week-check-title" className="font-semibold leading-relaxed">
        {t.L('The next days at your field', 'ថ្ងៃខាងមុខនៅដីរបស់អ្នក')}
      </h3>
      <div className="mt-2 grid gap-3 md:grid-cols-3">
        {week ? (
          <>
            <Check
              title={t.L('Water', 'ទឹក')}
              value={gap === null ? unknown : gap > 0 ? t.L('Less rain than water loss', 'ភ្លៀងតិចជាងទឹកដែលហួត') : t.L('Rain covers the water loss', 'ភ្លៀងគ្រប់នឹងទឹកដែលហួត')}
              tone={gap !== null && gap > 0 ? 'yellow' : ''}
            >
              {gap !== null && (
                <p>
                  {t.L(
                    `Rain ${mm(week.rainMm)}, water loss (ET₀) ${mm(week.et0Mm)}. The difference is ${t.num(perHa)} m³ per hectare, or ${t.num(perHa * area)} m³ on your ${ha} ha.`,
                    `ភ្លៀង ${mm(week.rainMm)} ទឹកហួត (ET₀) ${mm(week.et0Mm)}។ ខុសគ្នា ${t.num(perHa)} ម³ ក្នុងមួយហិកតា ឬ ${t.num(perHa * area)} ម³ លើដី ${ha} ហិកតារបស់អ្នក។`,
                  )}
                </p>
              )}
              <p>
                {isRice
                  ? t.L('Not an amount to pump. We cannot see the water in your field, so check its level first.', 'នេះមិនមែនជាបរិមាណទឹកត្រូវបូមទេ។ យើងមើលមិនឃើញទឹកក្នុងស្រែទេ សូមពិនិត្យកម្ពស់ទឹកជាមុន។')
                  : t.L('Not an amount to pump. Your crop and soil change it, so check the soil first.', 'នេះមិនមែនជាបរិមាណទឹកត្រូវស្រោចទេ។ ដំណាំ និងដីធ្វើឲ្យវាប្ដូរ សូមពិនិត្យដីជាមុន។')}
              </p>
            </Check>
            <Check
              title={t.L('Heat', 'កម្ដៅ')}
              value={
                week.hottest
                  ? t.L(`${t.num(week.hottest.maxTempC)}°C on ${t.date(week.hottest.date)}`, `${t.num(week.hottest.maxTempC)}°C ${t.date(week.hottest.date)}`)
                  : unknown
              }
              tone={hotDays ? 'orange' : ''}
            >
              <p>
                {hotDays === null
                  ? t.L('The hottest day in this forecast.', 'ថ្ងៃក្ដៅបំផុតក្នុងការព្យាករណ៍នេះ។')
                  : hotDays > 0
                    ? t.L(
                        `${t.num(hotDays)} of ${t.num(week.days.length)} days go above ${t.num(cropMaxC)}°C, the top of the range we use for this crop.`,
                        `${t.num(hotDays)} ក្នុងចំណោម ${t.num(week.days.length)} ថ្ងៃ លើស ${t.num(cropMaxC)}°C ដែលជាកម្រិតខ្ពស់បំផុតដែលយើងប្រើសម្រាប់ដំណាំនេះ។`,
                      )
                    : t.L(
                        `No day goes above ${t.num(cropMaxC)}°C, the top of the range we use for this crop.`,
                        `គ្មានថ្ងៃណាលើស ${t.num(cropMaxC)}°C ដែលជាកម្រិតខ្ពស់បំផុតដែលយើងប្រើសម្រាប់ដំណាំនេះទេ។`,
                      )}
              </p>
            </Check>
            <Check
              title={t.L('Wind', 'ខ្យល់')}
              value={
                week.windiest
                  ? t.L(`Gusts to ${t.num(week.windiest.gustKmh)} km/h on ${t.date(week.windiest.date)}`, `កន្ត្រាក់ដល់ ${t.num(week.windiest.gustKmh)} គ.ម/ម៉ោង ${t.date(week.windiest.date)}`)
                  : unknown
              }
              tone=""
            >
              <p>{t.L('The strongest wind in this forecast.', 'ខ្យល់ខ្លាំងបំផុតក្នុងការព្យាករណ៍នេះ។')}</p>
            </Check>
          </>
        ) : week === null ? (
          <div className="md:col-span-3">
            <MissingNote
              text={t.L('There is no fresh forecast for this place right now, so water, heat and wind are not known.', 'ឥឡូវនេះមិនមានការព្យាករណ៍ថ្មីសម្រាប់ទីនេះទេ ដូច្នេះយើងមិនដឹងអំពីទឹក កម្ដៅ និងខ្យល់ទេ។')}
              action={t.L('Try again', 'ព្យាយាមម្ដងទៀត')}
              onRetry={onRetry}
            />
          </div>
        ) : (
          <div className="md:col-span-3"><LoadingLines lines={2} height={56} label={t.L('Loading the forecast…', 'កំពុងផ្ទុកការព្យាករណ៍…')} /></div>
        )}
      </div>

      {/* Without checked river records for a place the answer is always "not known", so it is a line and not a big box. */}
      {!flood.loading && (
        <div className="mt-3">
          {level ? (
            <Check title={t.L('River flood (experimental)', 'ទឹកជំនន់ទន្លេ (ពិសោធន៍)')} value={t.pick(level)} tone={level.tone}>
              <p>{lang === 'kh' ? flood.data!.adviceKh : flood.data!.adviceEn}</p>
            </Check>
          ) : (
            <p className="rounded-2xl border border-hair px-4 py-3 text-[13.5px] leading-relaxed text-fg2">
              <strong className="font-semibold text-fg">{t.L('River flood: not known. ', 'ទឹកជំនន់ទន្លេ៖ មិនដឹង។ ')}</strong>
              {t.L(
                'We cannot estimate river floods yet. This does not mean the area is safe. Check official warnings.',
                'យើងមិនទាន់អាចប៉ាន់ស្មានទឹកជំនន់ទន្លេបានទេ។ នេះមិនមានន័យថាតំបន់នេះមានសុវត្ថិភាពទេ។ សូមតាមដានការព្រមានផ្លូវការ។',
              )}
            </p>
          )}
        </div>
      )}

      {week && (
        <div className="mt-3 overflow-x-auto rounded-2xl border border-hair">
          <table className="w-full min-w-[430px] text-left text-[13.5px] leading-relaxed tabular-nums">
            <thead className="bg-well text-[12.5px] text-fg2">
              <tr>
                <th scope="col" className="px-3.5 py-2 font-medium">{t.L('Day', 'ថ្ងៃ')}</th>
                <th scope="col" className="px-2 py-2 font-medium">{t.L('Rain', 'ភ្លៀង')}</th>
                <th scope="col" className="px-2 py-2 font-medium">{t.L('Chance', 'ឱកាសភ្លៀង')}</th>
                <th scope="col" className="px-2 py-2 font-medium">{t.L('Hottest', 'ក្ដៅបំផុត')}</th>
                <th scope="col" className="px-2 py-2 pr-3.5 font-medium">{t.L('Gusts', 'ខ្យល់កន្ត្រាក់')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hair">
              {week.days.map((d) => (
                <tr key={d.date}>
                  <th scope="row" className="whitespace-nowrap px-3.5 py-2 font-medium">{t.date(d.date)}</th>
                  <td className="whitespace-nowrap px-2 py-2">{mm(d.rainMm)}</td>
                  <td className="px-2 py-2">{d.rainChancePct === null ? '–' : `${t.num(d.rainChancePct)}%`}</td>
                  <td className="px-2 py-2">{d.maxTempC === null ? '–' : `${t.num(d.maxTempC)}°C`}</td>
                  <td className="whitespace-nowrap px-2 py-2 pr-3.5">{d.gustKmh === null ? '–' : `${t.num(d.gustKmh)} ${t.unit.kmh}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Check({ title, value, tone, children }: { title: string; value: string; tone: string; children?: ReactNode }) {
  return (
    <div
      className="rounded-2xl border border-hair bg-well p-4 text-[13.5px] leading-relaxed text-fg2"
      style={tone ? { background: `var(--lvb-${tone})`, color: `var(--lvc-${tone})` } : undefined}
    >
      <p className="text-[13px] font-medium">{title}</p>
      <p className={`text-[16px] font-semibold ${tone ? '' : 'text-fg'}`}>{value}</p>
      <div className="mt-1 space-y-1">{children}</div>
    </div>
  );
}
