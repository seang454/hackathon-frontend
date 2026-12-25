'use client';

import { useCallback, useEffect, useState } from 'react';
import { SolidCard } from '@/components/ui/SolidCard';
import { env } from '@/config/env';
import { useLanguage } from '@/providers/LanguageProvider';
import type { Bilingual } from '@/types/domain';
import { badge, row, secondary } from './AdminAccounts';

interface Doc {
  id: number;
  title: string;
  status: string;
  pageCount: number;
  aiNote: string | null;
  aiPagesRead: number;
}
interface Reader {
  available: boolean;
  dailyPages: number;
  usedToday: number;
}

const STATUS: Record<string, Bilingual> = {
  AI_QUEUED: { en: 'AI is reading', kh: 'AI កំពុងអាន' },
  NEEDS_AI: { en: 'Waiting for you', kh: 'កំពុងរង់ចាំអ្នក' },
  AI_FAILED: { en: 'Could not be read', kh: 'មិនអាចអានបាន' },
};
export const waitsForAi = (doc: { status: string }) => doc.status in STATUS;
const SHOWN = 30;

/** Khmer PDFs and scans whose stored text is of no use. The AI reads them only after an administrator starts it, because it uses the AI account. */
export function AdminPageReader({ token, docs, onChange }: { token: string; docs: Doc[]; onChange: () => void }) {
  const { t } = useLanguage();
  const [reader, setReader] = useState<Reader | null>(null);
  const [asking, setAsking] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetch(`${env.apiUrl}/ai/documents/reader`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' })
      .then((res) => (res.ok ? (res.json() as Promise<Reader>) : null))
      .then(setReader, () => setReader(null));
  }, [token]);
  useEffect(load, [load, docs]);

  async function send(id: number, method: 'POST' | 'DELETE') {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${env.apiUrl}/ai/documents/${id}/read`, { method, headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(20000) });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { detail?: string } | null;
        setError(body?.detail ?? t.L('It did not work. Try again.', 'មិនបានសម្រេចទេ។ សូមសាកម្ដងទៀត។'));
      }
    } catch {
      setError(t.L('No answer from the server. Look at the list before you try again.', 'ម៉ាស៊ីនមេមិនឆ្លើយតបទេ។ សូមមើលបញ្ជីមុនពេលសាកម្ដងទៀត។'));
    } finally {
      setBusy(false);
      setAsking(null);
      onChange();
    }
  }

  const order = ['AI_QUEUED', 'NEEDS_AI', 'AI_FAILED'];
  const sorted = [...docs].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status) || a.pageCount - b.pageCount);

  return (
    <SolidCard
      title={t.L(`Khmer PDFs and scans (${docs.length})`, `PDF ភាសាខ្មែរ និងឯកសារស្កេន (${t.digits(docs.length)})`)}
      note={
        <button type="button" className={secondary} onClick={onChange}>
          {t.L('Reload', 'ផ្ទុកឡើងវិញ')}
        </button>
      }
    >
      <p className="text-[13.5px] leading-relaxed text-fg2">
        {t.L(
          'The AI cannot search these yet. It can look at each page as a picture and write it in English, so that questions in both languages find it. This uses your Gemini account. Try one short PDF first and compare it.',
          'AI មិនទាន់អាចស្វែងរកក្នុងឯកសារទាំងនេះទេ។ វាអាចមើលទំព័រនីមួយៗជារូបភាព ហើយសរសេរជាភាសាអង់គ្លេស ដើម្បីឱ្យសំណួរទាំងពីរភាសារកឃើញ។ ការនេះប្រើគណនី Gemini របស់អ្នក។ សូមសាក PDF ខ្លីមួយជាមុន ហើយប្រៀបធៀប។',
        )}
      </p>
      {reader && (
        <p className="mt-1 text-[13.5px] font-medium leading-relaxed">
          {reader.available
            ? t.L(`Today: ${reader.usedToday} of ${reader.dailyPages} pages used`, `ថ្ងៃនេះ៖ បានប្រើ ${t.num(reader.usedToday)} ក្នុងចំណោម ${t.num(reader.dailyPages)} ទំព័រ`)
            : t.L('Not possible now: Gemini or MinIO is switched off.', 'ឥឡូវនេះមិនអាចធ្វើបានទេ៖ Gemini ឬ MinIO ត្រូវបានបិទ។')}
        </p>
      )}
      {error && <p role="alert" className="mt-2 text-[13.5px] text-[var(--lvc-red)]">{error}</p>}
      <ul className="mt-2 divide-y divide-hair">
        {sorted.slice(0, SHOWN).map((d) => (
          <li key={d.id} className={row}>
            <div className="min-w-0 flex-1 basis-full sm:basis-0">
              <a href={`${env.apiUrl}/ai/sources/${d.id}/pdf`} target="_blank" rel="noopener noreferrer" className="text-[14.5px] font-medium text-accent underline underline-offset-2 [overflow-wrap:anywhere]">
                {d.title}
              </a>
              <p className="text-[13px] leading-relaxed text-fg2">
                {d.aiPagesRead > 0
                  ? t.L(`${d.aiPagesRead} of ${d.pageCount} pages read`, `បានអាន ${t.num(d.aiPagesRead)} ក្នុងចំណោម ${t.num(d.pageCount)} ទំព័រ`)
                  : t.L(`${d.pageCount} pages`, `${t.num(d.pageCount)} ទំព័រ`)}
                {d.aiNote && ` · ${d.aiNote}`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={badge}>{t.pick(STATUS[d.status])}</span>
              {d.status === 'AI_QUEUED' ? (
                <button type="button" disabled={busy} className={secondary} onClick={() => void send(d.id, 'DELETE')}>{t.L('Stop', 'បញ្ឈប់')}</button>
              ) : asking === d.id ? (
                <>
                  <button type="button" disabled={busy} className={secondary} onClick={() => void send(d.id, 'POST')}>
                    {t.L(`Yes, read ${d.pageCount - d.aiPagesRead} pages`, `បាទ/ចាស អាន ${t.num(d.pageCount - d.aiPagesRead)} ទំព័រ`)}
                  </button>
                  <button type="button" className={secondary} onClick={() => setAsking(null)}>{t.L('Cancel', 'បោះបង់')}</button>
                </>
              ) : (
                <button type="button" disabled={busy || !reader?.available} className={secondary} onClick={() => setAsking(d.id)}>{t.L('Read with AI', 'អានដោយ AI')}</button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {docs.length > SHOWN && (
        <p className="mt-2 text-[13px] text-fg2">{t.L(`${docs.length - SHOWN} more, longer ones, are not shown.`, `នៅសល់ ${t.num(docs.length - SHOWN)} ទៀត ដែលវែងជាង មិនត្រូវបានបង្ហាញទេ។`)}</p>
      )}
    </SolidCard>
  );
}
