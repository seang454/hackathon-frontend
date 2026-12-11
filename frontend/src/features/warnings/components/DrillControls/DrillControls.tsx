'use client';
import { motion } from 'motion/react';
import { useLanguage } from '@/providers/LanguageProvider';
import type { Scenario } from '@/types/api';

const OPTIONS: { value: Scenario; en: string; kh: string }[] = [
  { value: 'normal', en: 'Sample forecast', kh: 'ព្យាករណ៍គំរូ' },
  { value: 'storm', en: 'Storm drill', kh: 'សមយុទ្ធព្យុះ' },
  { value: 'heat', en: 'Heat drill', kh: 'សមយុទ្ធកម្ដៅ' },
];

/** Switch between the sample forecast and the two practice drills. */
export function DrillControls({ scenario, onChange }: { scenario: Scenario; onChange: (s: Scenario) => void }) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-sm font-semibold text-muted">{t.L('Scenario', 'សេណារីយ៉ូ')}</span>
      <div role="radiogroup" aria-label={t.L('Scenario', 'សេណារីយ៉ូ')} className="relative flex rounded-full border border-line bg-white p-1">
        {OPTIONS.map((o) => {
          const on = o.value === scenario;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(o.value)}
              className={`relative z-10 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${on ? 'text-white' : 'text-navy-700 hover:text-navy-900'}`}
            >
              {on && (
                <motion.span
                  layoutId="drill-pill"
                  className={`absolute inset-0 -z-10 rounded-full ${o.value === 'normal' ? 'bg-navy-900' : 'bg-lv-red'}`}
                  transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                />
              )}
              {t.L(o.en, o.kh)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Striped red ribbon across the top during a drill. */
export function DrillRibbon() {
  const { t } = useLanguage();
  return (
    <div role="status" className="wfc-stripes bg-lv-red py-1.5 text-center text-sm font-bold tracking-wide text-white">
      {t.L('DRILL, NOT REAL · Practice numbers only, no alert is sent', 'សមយុទ្ធ មិនមែនពិត · លេខសម្រាប់ហាត់សមប៉ុណ្ណោះ មិនមានការព្រមានត្រូវបានផ្ញើទេ')}
    </div>
  );
}
