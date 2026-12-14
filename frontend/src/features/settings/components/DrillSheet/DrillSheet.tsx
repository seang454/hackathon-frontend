'use client';
import { useLanguage } from '@/providers/LanguageProvider';
import { useAppState } from '@/providers/AppStateProvider';
import { Sheet } from '@/components/ui/Sheet';
import { Segmented } from '@/components/ui/Segmented';

/** Practice scenarios, for trainers and hackathon judges. */
export function DrillSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useLanguage();
  const { scenario, setScenario } = useAppState();
  return (
    <Sheet open={open} onClose={onClose} title={t.L('Storm and heat drills', 'សមយុទ្ធព្យុះ និងកម្ដៅ')}>
      <div className="rounded-2xl bg-surface p-4">
        <p className="mb-4 text-[15px] leading-relaxed">
          {t.L(
            'A drill swaps the sample forecast for storm or heat numbers, so you can see how the warnings react. A red bar stays on screen until you end it. Nothing is sent.',
            'សមយុទ្ធប្ដូរការព្យាករណ៍គំរូ ទៅជាលេខព្យុះ ឬកម្ដៅ ដើម្បីមើលរបៀបដែលការព្រមានដំណើរការ។ របារក្រហមនឹងនៅលើអេក្រង់រហូតដល់អ្នកបញ្ចប់។ មិនមានអ្វីត្រូវបានផ្ញើទេ។',
          )}
        </p>
        <Segmented
          label={t.L('Scenario', 'សេណារីយ៉ូ')}
          value={scenario}
          onChange={setScenario}
          options={[
            { value: 'normal', label: t.L('No drill', 'គ្មានសមយុទ្ធ') },
            { value: 'storm', label: t.L('Storm', 'ព្យុះ') },
            { value: 'heat', label: t.L('Heat', 'កម្ដៅ') },
          ]}
        />
        <button type="button" onClick={onClose} className="v2-press mt-4 min-h-12 w-full rounded-2xl bg-accent text-[16px] font-semibold text-on-accent">
          {t.L('Show Home', 'បង្ហាញទំព័រដើម')}
        </button>
      </div>
    </Sheet>
  );
}
