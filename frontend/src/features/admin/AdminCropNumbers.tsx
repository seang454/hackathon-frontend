'use client';

import { useState, type FormEvent } from 'react';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { SolidCard } from '@/components/ui/SolidCard';
import { env } from '@/config/env';
import { daysSince, MAX_PRICE_AGE_DAYS, type NumberValue } from '@/lib/domain/cropNumbers';
import { useLanguage } from '@/providers/LanguageProvider';
import type { Bilingual } from '@/types/domain';
import { badge, Listing, row, secondary, useAdminList, useDay } from './AdminAccounts';

interface NumberRow {
  id: number;
  kind: string;
  item: string;
  nameEn: string;
  nameKh: string;
  value: NumberValue;
  origin: string;
  note: string | null;
  createdBy: string | null;
}
interface View {
  current: NumberRow[];
  waiting: NumberRow[];
  checks: { source: string; checkedAt: string; ok: boolean; message: string }[];
  choices: { code: string; nameEn: string; nameKh: string; kinds: string[] }[];
}

const KINDS: Record<string, Bilingual & { unit: Bilingual }> = {
  PRICE: { en: 'Price paid to farmers', kh: 'តម្លៃបង់ឱ្យកសិករ', unit: { en: '៛ per kg', kh: '៛/គ.ក្រ' } },
  AVERAGE: { en: 'Average harvest', kh: 'ទិន្នផលមធ្យម', unit: { en: 'kg per hectare', kh: 'គ.ក្រ/ហិកតា' } },
  USD_RATE: { en: 'Dollar rate', kh: 'អត្រាប្ដូរប្រាក់ដុល្លារ', unit: { en: '៛ per $1', kh: '៛/$1' } },
  MARKET: { en: 'Town market price', kh: 'តម្លៃផ្សារ', unit: { en: '៛ per kg', kh: '៛/គ.ក្រ' } },
};
const SOURCES: { code: string; name: Bilingual }[] = [
  { code: 'WFP', name: { en: 'Market prices (WFP), every Monday', kh: 'តម្លៃផ្សារ (WFP) រៀងរាល់ថ្ងៃច័ន្ទ' } },
  { code: 'FAOSTAT', name: { en: 'Average harvests (FAO), every month', kh: 'ទិន្នផលមធ្យម (FAO) រៀងរាល់ខែ' } },
];
/** A farm price changes often, so it is marked long before farmers stop seeing it. */
const OLD_PRICE_DAYS = 60;
const input = 'min-h-11 w-full rounded-xl border border-hair bg-surface px-3.5 text-[14px] text-fg placeholder:text-fg2';

export function AdminCropNumbers({ token }: { token: string }) {
  const { t } = useLanguage();
  const time = useDay(true);
  const list = useAdminList<View>(token, 'crop-numbers');
  const [item, setItem] = useState('RICE_OM');
  const [kind, setKind] = useState('PRICE');
  const [show, setShow] = useState('PRICE');
  const [asking, setAsking] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ bad: boolean; text: string } | null>(null);
  const now = Date.now();

  const choices = list.data?.choices ?? [];
  const kinds = choices.find((c) => c.code === item)?.kinds ?? ['PRICE'];
  const day = (iso: string) => `${t.dayMonth(iso)} ${t.digits(iso.slice(0, 4))}`;
  const amount = ({ kind: k, value: v }: NumberRow) =>
    `${v.low === v.high ? t.num(v.low) : `${t.num(v.low)}–${t.num(v.high)}`} ${t.pick(KINDS[k].unit)}`;

  /** The server explains a refused number in one English sentence. */
  async function send(path: string, done: string, body?: unknown) {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`${env.apiUrl}/admin/crop-numbers${path}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) {
        const reason = res.status === 400 || res.status === 409 ? ((await res.json().catch(() => null)) as { detail?: string; message?: string } | null) : null;
        setMessage({ bad: true, text: reason?.detail ?? reason?.message ?? t.L('Not saved. Try again.', 'មិនបានរក្សាទុកទេ។ សូមសាកម្ដងទៀត។') });
        return false;
      }
      setMessage({ bad: false, text: done });
      return true;
    } catch {
      setMessage({ bad: true, text: t.L('No clear answer from the server. Look at the list before you try again.', 'មិនទទួលបានចម្លើយច្បាស់លាស់ពីម៉ាស៊ីនមេទេ។ សូមមើលបញ្ជីមុនពេលសាកម្ដងទៀត។') });
      return false;
    } finally {
      setBusy(false);
      setAsking(null);
      list.reload();
    }
  }

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, String(value).trim() || null]));
    const ok = await send('', t.L('Saved. Farmers see it now.', 'បានរក្សាទុក។ កសិករឃើញវាឥឡូវនេះ។'), {
      ...data,
      item,
      kind: kinds.includes(kind) ? kind : kinds[0],
      low: Number(data.low),
      high: data.high === null ? null : Number(data.high),
    });
    if (ok) form.reset();
  }

  const rows = (list.data?.current ?? []).filter((r) => r.kind === show);
  const about = (r: NumberRow) => (
    <div className="min-w-0">
      <p className="text-[14.5px] font-medium">
        {t.L(r.nameEn, r.nameKh)} · <span className="tabular-nums">{amount(r)}</span>
      </p>
      <p className="[overflow-wrap:anywhere] text-[13px] leading-relaxed text-fg2">
        {day(r.value.date)} ·{' '}
        <a href={r.value.url} target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2">{t.L(r.value.sourceEn, r.value.sourceKh)}</a>
        {r.createdBy && ` · ${t.L('Typed by', 'បញ្ចូលដោយ')} ${r.createdBy}`}
      </p>
      {r.note && <p className="text-[13px] leading-relaxed text-[var(--lvc-yellow)]">{r.note}</p>}
    </div>
  );

  return (
    <SolidCard title={t.L('Crop prices and harvests', 'តម្លៃ និងទិន្នផលដំណាំ')} note={t.L('For the Crop weather page and the AI', 'សម្រាប់ទំព័រអាកាសធាតុដំណាំ និង AI')}>
      {message && (
        <p role="status" className="mb-3 rounded-2xl px-4 py-3 text-[14px] font-medium leading-relaxed" style={{ background: `var(--lvb-${message.bad ? 'red' : 'green'})`, color: `var(--lvc-${message.bad ? 'red' : 'green'})` }}>
          {message.text}
        </p>
      )}
      <Listing list={list} empty={false}>
        <div className="space-y-6">
          {!!list.data?.waiting.length && (
            <section>
              <h3 className="font-semibold leading-relaxed">{t.L('Waiting for you', 'កំពុងរង់ចាំអ្នក')} ({t.num(list.data.waiting.length)})</h3>
              <p className="text-[13px] leading-relaxed text-fg2">{t.L('Farmers do not see these numbers yet. Open the source and compare first.', 'កសិករមិនទាន់ឃើញលេខទាំងនេះទេ។ សូមបើកប្រភព ហើយប្រៀបធៀបជាមុន។')}</p>
              <ul className="divide-y divide-hair">
                {list.data.waiting.map((r) => {
                  const used = list.data!.current.find((c) => c.kind === r.kind && c.item === r.item);
                  return (
                    <li key={r.id} className={row}>
                      <div className="min-w-0">
                        {about(r)}
                        <p className="text-[13px] text-fg2">{t.pick(KINDS[r.kind])} · {t.L('Now in use: ', 'កំពុងប្រើ៖ ')}{used ? amount(used) : '–'}</p>
                      </div>
                      <div className="flex gap-2">
                        <button type="button" disabled={busy} className={secondary} onClick={() => void send(`/${r.id}/accept`, t.L('Accepted. Farmers see it now.', 'បានយល់ព្រម។ កសិករឃើញវាឥឡូវនេះ។'))}>{t.L('Accept', 'យល់ព្រម')}</button>
                        <button type="button" disabled={busy} className={secondary} onClick={() => void send(`/${r.id}/reject`, t.L('Refused.', 'បានបដិសេធ។'))}>{t.L('Refuse', 'បដិសេធ')}</button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <form onSubmit={(e) => void add(e)} className="grid gap-3 sm:grid-cols-2">
            <h3 className="font-semibold leading-relaxed sm:col-span-2">{t.L('Add a new number', 'បន្ថែមលេខថ្មី')}</h3>
            <GlassSelect value={item} onChange={setItem} ariaLabel={t.L('About', 'អំពី')} options={choices.map((c) => ({ value: c.code, label: t.L(c.nameEn, c.nameKh) }))} />
            <GlassSelect value={kinds.includes(kind) ? kind : kinds[0]} onChange={setKind} ariaLabel={t.L('Kind', 'ប្រភេទ')} options={kinds.map((k) => ({ value: k, label: `${t.pick(KINDS[k])} (${t.pick(KINDS[k].unit)})` }))} />
            <Field label={t.L('Number, or the lowest', 'លេខ ឬលេខទាបបំផុត')}><input name="low" type="number" step="any" min="0" required className={input} /></Field>
            <Field label={t.L('Highest (optional)', 'លេខខ្ពស់បំផុត (មិនបង្ខំ)')}><input name="high" type="number" step="any" min="0" className={input} /></Field>
            <Field label={t.L('Day of this number', 'ថ្ងៃនៃលេខនេះ')}><input name="date" type="date" required max={new Date(now + 7 * 3_600_000).toISOString().slice(0, 10)} className={input} /></Field>
            <Field label={t.L('Place (optional)', 'ទីកន្លែង (មិនបង្ខំ)')}><input name="whereEn" maxLength={120} className={input} /></Field>
            <Field label={t.L('Source', 'ប្រភព')}><input name="sourceEn" required maxLength={200} placeholder={t.L('e.g. Cambodia Rice Federation', 'ឧ. សហព័ន្ធស្រូវអង្ករកម្ពុជា')} className={input} /></Field>
            <Field label={t.L('Link to the source', 'តំណទៅប្រភព')}><input name="url" type="url" required pattern="https://.*" maxLength={500} placeholder="https://" className={input} /></Field>
            <button type="submit" disabled={busy} className="v2-press min-h-11 rounded-full bg-accent px-5 text-[14px] font-medium text-on-accent disabled:opacity-50 sm:col-span-2">{t.L('Save and show to farmers', 'រក្សាទុក និងបង្ហាញដល់កសិករ')}</button>
          </form>

          <section>
            <h3 className="font-semibold leading-relaxed">{t.L('Open data', 'ទិន្នន័យបើកចំហ')}</h3>
            <ul className="divide-y divide-hair">
              {SOURCES.map(({ code, name }) => {
                const check = list.data?.checks.find((c) => c.source === code);
                return (
                  <li key={code} className={row}>
                    <div className="min-w-0">
                      <p className="text-[14.5px] font-medium">{t.pick(name)}</p>
                      <p className={`text-[13px] leading-relaxed ${check && !check.ok ? 'text-[var(--lvc-red)]' : 'text-fg2'}`}>
                        {check ? `${time(check.checkedAt)} · ${check.message}` : t.L('Not checked yet', 'មិនទាន់បានពិនិត្យ')}
                      </p>
                    </div>
                    <button type="button" disabled={busy} className={secondary} onClick={() => void send(`/check?source=${code}`, t.L('Started. Press Reload in about a minute.', 'បានចាប់ផ្ដើម។ សូមចុច «ផ្ទុកឡើងវិញ» ក្នុងមួយនាទីទៀត។'))}>{t.L('Check now', 'ពិនិត្យឥឡូវ')}</button>
                  </li>
                );
              })}
            </ul>
            <button type="button" className={secondary} onClick={list.reload}>{t.L('Reload', 'ផ្ទុកឡើងវិញ')}</button>
          </section>

          <section>
            <h3 className="mb-2 font-semibold leading-relaxed">{t.L('Numbers in use', 'លេខដែលកំពុងប្រើ')}</h3>
            <GlassSelect value={show} onChange={setShow} ariaLabel={t.L('Kind', 'ប្រភេទ')} options={Object.keys(KINDS).map((k) => ({ value: k, label: t.pick(KINDS[k]) }))} />
            <ul className="divide-y divide-hair">
              {rows.map((r) => {
                const age = daysSince(r.value.date, now);
                const priced = r.kind !== 'AVERAGE';
                return (
                  <li key={r.id} className={row}>
                    {about(r)}
                    <div className="flex flex-wrap items-center gap-2">
                      {priced && age > MAX_PRICE_AGE_DAYS && r.kind !== 'USD_RATE' ? (
                        <span className={badge}>{t.L('Too old, not shown', 'ចាស់ពេក មិនបង្ហាញ')}</span>
                      ) : (
                        priced && r.kind !== 'MARKET' && age > OLD_PRICE_DAYS && <span className={badge}>{t.L(`${age} days old`, `${t.digits(age)} ថ្ងៃហើយ`)}</span>
                      )}
                      {asking === r.id ? (
                        <>
                          <button type="button" disabled={busy} className={secondary} onClick={() => void send(`/${r.id}/reject`, t.L('Taken back. The number before it is shown again, if there is one.', 'បានដកចេញ។ លេខមុននេះត្រូវបានបង្ហាញឡើងវិញ បើមាន។'))}>{t.L('Yes, take it back', 'បាទ/ចាស ដកចេញ')}</button>
                          <button type="button" className={secondary} onClick={() => setAsking(null)}>{t.L('Keep', 'ទុក')}</button>
                        </>
                      ) : (
                        <button type="button" className={secondary} onClick={() => setAsking(r.id)}>{t.L('Take back', 'ដកចេញ')}</button>
                      )}
                    </div>
                  </li>
                );
              })}
              {!rows.length && <li className="py-3 text-[14px] text-fg2">{t.L('Nothing yet.', 'មិនទាន់មានអ្វីទេ។')}</li>}
            </ul>
          </section>
        </div>
      </Listing>
    </SolidCard>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-[13.5px] font-medium">
      <span className="mb-1 block leading-relaxed">{label}</span>
      {children}
    </label>
  );
}
