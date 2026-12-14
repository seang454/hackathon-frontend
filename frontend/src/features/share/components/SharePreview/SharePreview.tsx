'use client';
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useLanguage } from '@/providers/LanguageProvider';
import { adviceFor } from '@/lib/domain/advice';
import { alertText, capRecord } from '@/lib/domain/share';
import { Card } from '@/components/ui/Card';
import { LoadingBlock, SourceTag } from '@/components/ui/States';
import { IconCopy, IconSend } from '@/components/ui/Icons';
import type { CommuneDetail, ForecastDay } from '@/types/api';
import type { Alert, Audience } from '@/types/domain';

interface Props {
  commune: CommuneDetail | undefined;
  top: Alert | undefined;
  adviceTop: Alert | undefined;
  drill: boolean;
  audience: Audience;
  days: ForecastDay[];
}

/** Telegram-style message and CAP record. Preview only: nothing is sent. */
export function SharePreview({ commune, top, adviceTop, drill, audience, days }: Props) {
  const { t, lang } = useLanguage();
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(id);
  }, [toast]);

  const text = useMemo(
    () => (commune ? alertText({ commune, top, drill, audience, lang, advice: adviceFor(adviceTop, audience)[lang] }) : ''),
    [commune, top, adviceTop, drill, audience, lang],
  );
  const cap = useMemo(() => (commune ? JSON.stringify(capRecord(commune, top, drill, days), null, 2) : ''), [commune, top, drill, days]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setToast(t.L('Copied. Nothing was sent.', 'បានចម្លង។ មិនមានអ្វីត្រូវបានផ្ញើទេ។'));
    } catch {
      setToast(t.L('Copy failed. Select the text instead.', 'ចម្លងមិនបាន។ សូមជ្រើសអត្ថបទដោយដៃ។'));
    }
  };

  return (
    <Card
      id="share"
      icon={<IconSend size={19} />}
      title={t.L('Share the alert', 'ចែករំលែកការព្រមាន')}
      subtitle={t.L('How it would look on the commune’s Telegram channel', 'របៀបដែលវានឹងបង្ហាញលើឆានែល Telegram របស់ឃុំ')}
      action={<SourceTag kind="preview" />}
      delay={0.14}
    >
      {!commune ? (
        <LoadingBlock lines={5} />
      ) : (
        <>
          <div className="rounded-2xl bg-[#dfe9f3] p-3 sm:p-4">
            <div className="relative max-w-md rounded-2xl rounded-bl-md bg-white p-3.5 shadow-sm">
              <p className="mb-1 text-xs font-semibold text-blue-600">{t.L('Commune weather channel', 'ឆានែលអាកាសធាតុឃុំ')}</p>
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-ink">{text}</pre>
              <p className="mt-1 text-right text-[11px] text-muted">{t.L('preview', 'មើលជាមុន')}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" onClick={copy} className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-700">
              <IconCopy size={16} /> {t.L('Copy message', 'ចម្លងសារ')}
            </button>
            <span className="text-xs text-muted">{t.L('Preview only. Nothing is sent.', 'មើលជាមុនប៉ុណ្ណោះ។ មិនមានអ្វីត្រូវបានផ្ញើទេ។')}</span>
          </div>
          <details className="group mt-3">
            <summary className="cursor-pointer text-sm font-semibold text-blue-600 marker:content-none">
              <span className="inline-block transition-transform group-open:rotate-90">▸</span> {t.L('Show the CAP record for agencies', 'បង្ហាញកំណត់ត្រា CAP សម្រាប់ស្ថាប័ន')}
            </summary>
            <pre className="mt-2 max-h-72 overflow-auto rounded-xl bg-paper p-3 text-xs">{cap}</pre>
          </details>
        </>
      )}
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-navy-900 px-4 py-2 text-sm text-white shadow-[var(--shadow-pop)] md:bottom-6"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
