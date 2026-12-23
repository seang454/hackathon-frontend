'use client';
import { useLanguage } from '@/providers/LanguageProvider';
import { useAppState } from '@/providers/AppStateProvider';
import { Segmented } from '@/components/ui/Segmented';

/** Practice scenarios, for trainers and hackathon judges. Used in the drill sheet and on About the data. */
export function DrillPicker() {
  const { t } = useLanguage();
  const { scenario, setScenario } = useAppState();
  return (
    <>
      <p className="mb-4 text-[15px] leading-relaxed">
        {t.L(
          'A drill swaps the model forecast for storm or heat numbers, so you can see how the warnings react. A red bar stays on screen until you end it. Nothing is sent.',
          'សមយុទ្ធប្ដូរការព្យាករណ៍តាមម៉ូដែល ទៅជាលេខព្យុះ ឬកម្ដៅ ដើម្បីមើលរបៀបដែលការព្រមានដំណើរការ។ របារក្រហមនឹងនៅលើអេក្រង់រហូតដល់អ្នកបញ្ចប់។ មិនមានអ្វីត្រូវបានផ្ញើទេ។',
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
    </>
  );
}
