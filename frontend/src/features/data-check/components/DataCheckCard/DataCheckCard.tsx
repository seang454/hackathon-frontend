'use client';
import { useLanguage } from '@/providers/LanguageProvider';
import { useDataCheck } from '@/hooks/useWeatherData';
import { Card } from '@/components/ui/Card';
import { ErrorState, LoadingBlock } from '@/components/ui/States';
import { IconAlert, IconInfo, IconShield } from '@/components/ui/Icons';
import { LevelIcon } from '@/components/ui/LevelIcon';

/** Checks run on the open data before anyone is warned. */
export function DataCheckCard() {
  const { t } = useLanguage();
  const check = useDataCheck();
  return (
    <Card id="data" icon={<IconShield size={19} />} title={t.L('Data check', 'ពិនិត្យទិន្នន័យ')} subtitle={t.L('What we verify before warning anyone', 'អ្វីដែលយើងពិនិត្យ មុនពេលព្រមាន')} delay={0.06}>
      {check.error && !check.data ? (
        <ErrorState error={check.error} onRetry={check.retry} />
      ) : !check.data ? (
        <LoadingBlock lines={5} />
      ) : (
        <ul className="space-y-2.5">
          {check.data.data.map((item, i) => (
            <li key={i} className="flex gap-3 rounded-xl bg-paper p-3">
              <span className="mt-0.5 shrink-0">
                {item.kind === 'ok' ? <LevelIcon level="green" size={20} /> : item.kind === 'warn' ? <IconAlert size={20} className="text-lv-orange" /> : <IconInfo size={20} className="text-blue-600" />}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{t.pick(item.title)}</p>
                <p className="mt-0.5 text-sm text-muted">{t.pick(item.detail)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
