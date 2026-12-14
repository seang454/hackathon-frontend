'use client';
import { useLanguage } from '@/providers/LanguageProvider';
import { ALERT_TITLE } from '@/lib/domain/rules';
import { alertText, alertWhen } from '@/lib/domain/warningStatus';
import { LevelLabel } from '@/components/ui/LevelLabel';
import { Sheet } from '@/components/ui/Sheet';
import type { ForecastDay } from '@/types/api';
import type { Alert } from '@/types/domain';

interface Props {
  open: boolean;
  onClose: () => void;
  alerts: Alert[];
  days: ForecastDay[];
  readingTime: string | undefined;
  note: string;
}

/** Every warning, most serious first. Each one sits on a solid surface. */
export function WarningsSheet({ open, onClose, alerts, days, readingTime, note }: Props) {
  const { t } = useLanguage();
  return (
    <Sheet open={open} onClose={onClose} title={t.L('All warnings', 'ការព្រមានទាំងអស់')}>
      <ul className="space-y-2.5">
        {alerts.map((a) => (
          <li key={`${a.type}-${a.day}`} className="rounded-2xl p-4" style={{ background: `var(--lvb-${a.level})` }}>
            <LevelLabel level={a.level} className="text-[14px]" />
            <h3 className="text-[17px] font-semibold leading-relaxed">{t.pick(ALERT_TITLE[a.type])}</h3>
            <p className="text-[14px] font-medium">{alertWhen(a, days, readingTime, t)}</p>
            <p className="mt-0.5 text-[15px] leading-relaxed">{alertText(a, t)}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[13px] leading-relaxed text-fg2">
        {note}. {t.L('Warning limits are a draft, to be agreed with the Department of Meteorology.', 'កម្រិតព្រមានជាសេចក្ដីព្រាង ដែលត្រូវឯកភាពជាមួយនាយកដ្ឋានឧតុនិយម។')}
      </p>
    </Sheet>
  );
}
