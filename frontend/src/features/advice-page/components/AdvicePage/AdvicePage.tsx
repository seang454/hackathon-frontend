'use client';
import { PageHeader } from '@/components/layout/PageHeader';
import { useLanguage } from '@/providers/LanguageProvider';
import { useWeather } from '@/providers/WeatherProvider';
import { AudienceAdvice } from '../AudienceAdvice';
import { MessagePreview } from '../MessagePreview';
import { QuestionBox } from '../QuestionBox';
import { WarningStrip } from '../WarningStrip';

/** The warning, then what each group should do, a question box, and the messages that could be shared. */
export function AdvicePage() {
  const { t } = useLanguage();
  const { commune } = useWeather();
  return (
    <>
      <PageHeader title={t.L('Advice', 'ដំបូន្មាន')}>{commune ? t.L(`For ${commune.en}, ${commune.province.en}`, `សម្រាប់${commune.kh} ខេត្ត${commune.province.kh}`) : t.L('Loading your place…', 'កំពុងបើកទីតាំង…')}</PageHeader>
      <div className="grid gap-3 lg:gap-5">
        <WarningStrip />
        <AudienceAdvice />
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-3 lg:grid-cols-2 lg:gap-5">
          <QuestionBox />
          <MessagePreview />
        </div>
      </div>
    </>
  );
}
