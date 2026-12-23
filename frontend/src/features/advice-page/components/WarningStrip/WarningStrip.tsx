'use client';
import Link from 'next/link';
import { useLanguage } from '@/providers/LanguageProvider';
import { useWeather } from '@/providers/WeatherProvider';
import { LEVELS } from '@/lib/domain/levels';
import { adviceAlert } from '@/lib/domain/advice';
import { ALERT_TITLE } from '@/lib/domain/rules';
import { alertWhen } from '@/lib/domain/warningStatus';
import { LevelIcon } from '@/components/ui/LevelIcon';
import { IconAlert, IconChevronRight } from '@/components/ui/Icons';

/** Which warning the advice below is about. */
export function WarningStrip() {
  const { t } = useLanguage();
  const { status, days = [], reading, drill } = useWeather();
  const alert = status.kind === 'warning' ? adviceAlert(status.alerts) : undefined;
  const level = alert?.level ?? (status.kind === 'clear' ? 'green' : null);

  const title = alert
    ? `${t.pick(LEVELS[alert.level])}${t.L(': ', '៖ ')}${t.pick(ALERT_TITLE[alert.type])}`
    : status.kind === 'clear'
      ? t.pick(LEVELS.green)
      : status.kind === 'loading'
        ? t.L('Checking for warnings…', 'កំពុងពិនិត្យការព្រមាន…')
        : t.L('We can’t check for warnings', 'មិនអាចពិនិត្យការព្រមានបានទេ');
  const line = alert
    ? alertWhen(alert, days, reading?.updated, t)
    : status.kind === 'clear'
      ? t.L('Nothing passes the warning limits in the next 3 days.', 'គ្មានអ្វីលើសកម្រិតព្រមានក្នុងរយៈពេល ៣ ថ្ងៃខាងមុខទេ។')
      : status.kind === 'missing'
        ? t.L('Some data is missing. This does not mean the weather is safe.', 'ទិន្នន័យខ្លះបាត់។ នេះមិនមានន័យថាអាកាសធាតុមានសុវត្ថិភាពទេ។')
        : '';

  return (
    <section role="status" className="flex min-h-[92px] items-center gap-3.5 rounded-[22px] p-4 shadow-[var(--c-shadow)] sm:px-5" style={{ background: level ? `var(--lvb-${level})` : 'var(--c-card)' }}>
      <span className="shrink-0">{level ? <LevelIcon level={level} size={36} /> : <IconAlert size={34} />}</span>
      <div className="min-w-0 flex-1">
        <h2 className="text-[18px] font-semibold leading-normal">{title}</h2>
        <p className="text-[15px] leading-relaxed">{line}</p>
        {status.kind === 'warning' && status.incomplete && <p className="text-[14px] font-semibold">{t.L('Some data is missing, so there may be other warnings.', 'ទិន្នន័យខ្លះបាត់ ដូច្នេះអាចមានការព្រមានផ្សេងទៀត។')}</p>}
        {(alert || status.kind === 'clear') && (
          <p className="text-[13px] text-fg2">{drill ? t.L('Drill, not a real warning', 'សមយុទ្ធ មិនមែនការព្រមានពិត') : t.L('Experimental advisory, not an official warning', 'ការណែនាំសាកល្បង មិនមែនការព្រមានផ្លូវការ')}</p>
        )}
      </div>
      <Link href="/" aria-label={t.L('See the warning on Home', 'មើលការព្រមាននៅទំព័រដើម')} className="v2-press grid size-11 shrink-0 place-items-center rounded-2xl hover:bg-fg/8">
        <IconChevronRight size={20} />
      </Link>
    </section>
  );
}
