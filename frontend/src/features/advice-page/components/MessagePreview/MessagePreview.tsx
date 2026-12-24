'use client';
import { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '@/providers/LanguageProvider';
import { useWeather } from '@/providers/WeatherProvider';
import { adviceAlert, adviceFor } from '@/lib/domain/advice';
import { noWarningMessage } from '@/lib/domain/rules';
import { alertText as alertSentence } from '@/lib/domain/warningStatus';
import { alertText, capRecord } from '@/lib/domain/share';
import { makeT } from '@/lib/i18n/translate';
import { SolidCard } from '@/components/ui/SolidCard';
import { Segmented } from '@/components/ui/Segmented';
import { AnimatedTabPanel } from '@/components/motion';
import { IconCopy } from '@/components/ui/Icons';

/** What a commune's Telegram channel, or an agency reading CAP, would receive. Nothing is ever sent. */
export function MessagePreview() {
  const { t, lang } = useLanguage();
  const { commune, status, days, reading, audience, drill } = useWeather();
  const [kind, setKind] = useState<'telegram' | 'cap'>('telegram');
  const [copied, setCopied] = useState<'ok' | 'failed' | null>(null);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(null), 3000);
    return () => clearTimeout(id);
  }, [copied]);

  // Without complete data there is no message: it would read as "normal weather".
  const ready = commune && days && (status.kind === 'clear' || (status.kind === 'warning' && !status.incomplete));
  const message = useMemo(() => {
    if (!ready) return '';
    const alerts = status.kind === 'warning' ? status.alerts : [];
    const top = alerts[0];
    const say = (l: 'kh' | 'en') => (top ? alertSentence(top, makeT(l)) : noWarningMessage(l));
    if (kind === 'cap') return JSON.stringify(capRecord(commune, top, drill, days, { kh: say('kh'), en: say('en'), readingTime: reading?.updated }), null, 2);
    const text = alertText({ commune, top, drill, audience, lang, advice: adviceFor(adviceAlert(alerts), audience)[lang], message: say(lang) });
    return text;
  }, [ready, status, kind, commune, drill, days, reading, audience, lang]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied('ok');
    } catch {
      setCopied('failed');
    }
  };

  return (
    <SolidCard title={t.L('Share the alert', 'ចែករំលែកការព្រមាន')} note={t.L('Preview only, nothing is sent', 'មើលជាមុនប៉ុណ្ណោះ មិនផ្ញើទេ')}>
      <Segmented
        label={t.L('Message type', 'ប្រភេទសារ')}
        value={kind}
        onChange={setKind}
        options={[
          { value: 'telegram', label: t.L('Telegram message', 'សារ Telegram') },
          { value: 'cap', label: t.L('CAP for agencies', 'CAP សម្រាប់ស្ថាប័ន') },
        ]}
      />
      {!ready ? (
        <p role="status" className="mt-3 rounded-2xl bg-well p-4 text-[15px] leading-relaxed">
          {status.kind === 'loading' || !commune
            ? t.L('Preparing the message…', 'កំពុងរៀបចំសារ…')
            : t.L('Some weather data is missing, so there is no message to preview.', 'ទិន្នន័យអាកាសធាតុខ្លះបាត់ ដូច្នេះគ្មានសារសម្រាប់មើលជាមុនទេ។')}
        </p>
      ) : (
        <>
          <AnimatedTabPanel activeKey={kind} index={kind === 'telegram' ? 0 : 1} className="mt-3">
            {kind === 'telegram' ? (
              <div className="rounded-2xl bg-[var(--map-water)] p-3 sm:p-4">
                <div className="max-w-[46ch] rounded-2xl rounded-bl-md bg-surface p-4">
                  <p className="text-[14px] font-semibold text-accent">{t.L('Commune weather channel', 'ឆានែលអាកាសធាតុឃុំ')}</p>
                  <p className="mt-1 whitespace-pre-line text-[15px] leading-relaxed">{message}</p>
                </div>
              </div>
            ) : (
              <div>
                <p className="text-[14px] leading-relaxed text-fg2">
                  {t.L('The Common Alerting Protocol is a shared format that warning systems can read. ', 'CAP គឺជាទម្រង់រួម ដែលប្រព័ន្ធព្រមានអាចអានបាន។ ')}
                  {drill ? t.L('Status “Exercise” marks a drill.', 'ស្ថានភាព “Exercise” មានន័យថាសមយុទ្ធ។') : t.L('Status “Test” marks it as not real.', 'ស្ថានភាព “Test” មានន័យថាមិនមែនពិត។')}
                </p>
                <pre tabIndex={0} aria-label="CAP" className="mt-2 max-h-[360px] overflow-auto overscroll-contain rounded-2xl bg-well p-4 font-mono text-[13px] leading-relaxed">{message}</pre>
              </div>
            )}
          </AnimatedTabPanel>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
            <button type="button" onClick={copy} className="v2-press inline-flex min-h-12 items-center gap-2 rounded-xl bg-accent px-5 text-[16px] font-semibold text-on-accent">
              <IconCopy size={18} /> {t.L('Copy', 'ចម្លង')}
            </button>
            <p role="status" className="text-[14px] font-medium">
              {copied === 'ok' && t.L('Copied. Nothing was sent.', 'បានចម្លង។ មិនមានអ្វីត្រូវបានផ្ញើទេ។')}
              {copied === 'failed' && t.L('Copy did not work. Select the text instead.', 'ចម្លងមិនបាន។ សូមជ្រើសអត្ថបទដោយដៃ។')}
            </p>
          </div>
        </>
      )}
    </SolidCard>
  );
}
