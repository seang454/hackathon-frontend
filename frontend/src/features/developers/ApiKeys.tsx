'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { LoadingLines, MissingNote, SolidCard } from '@/components/ui/SolidCard';
import { env } from '@/config/env';
import { useAppState } from '@/providers/AppStateProvider';
import { useLanguage } from '@/providers/LanguageProvider';

type Key = { id: number; name: string; prefix: string; createdAt: string; lastUsedAt: string | null };
type Overview = { allowed: boolean; dailyLimit: number; usedToday: number; aiDailyLimit?: number; aiUsedToday?: number; maxKeys: number; keys: Key[] };

const primary = 'v2-press inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-5 text-[14px] font-medium text-on-accent disabled:opacity-50';
const secondary = 'v2-press min-h-11 rounded-full border border-hair bg-surface px-4 text-[13.5px] font-medium text-fg hover:bg-well disabled:opacity-50';

export function ApiKeys() {
  const { t } = useLanguage();
  const { session } = useAppState();
  return (
    <SolidCard title={t.L('Your keys', 'សោរបស់អ្នក')}>
      {session ? (
        <KeyList key={session.userId} token={session.token} />
      ) : (
        <>
          <p className="mb-3 text-[14px] leading-relaxed">{t.L('Sign in to see your keys.', 'សូមចូលគណនី ដើម្បីមើលសោរបស់អ្នក។')}</p>
          <Link href="/sign-in" className={primary}>{t.L('Sign in', 'ចូលគណនី')}</Link>
        </>
      )}
    </SolidCard>
  );
}

function KeyList({ token }: { token: string }) {
  const { t, lang } = useLanguage();
  const [data, setData] = useState<Overview | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [made, setMade] = useState<{ name: string; key: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [removing, setRemoving] = useState<number | null>(null);

  const call = useCallback(
    async (path: string, method: string, body?: object) => {
      const res = await fetch(`${env.apiUrl}/auth/api-keys${path}`, {
        method,
        headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        cache: 'no-store',
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) {
        const problem = (await res.json().catch(() => null)) as { detail?: string } | null;
        throw new Error(problem?.detail ?? '');
      }
      return res.status === 204 ? null : res.json();
    },
    [token],
  );

  const load = useCallback(
    () =>
      call('', 'GET').then(
        (next) => {
          setData(next as Overview);
          setFailed(false);
        },
        () => setFailed(true),
      ),
    [call],
  );

  useEffect(() => {
    void load();
  }, [load]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
      await load();
    } catch (err) {
      setError((err instanceof Error && err.message) || t.L('Please try again.', 'សូមសាកម្ដងទៀត។'));
    } finally {
      setBusy(false);
    }
  }

  function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const name = String(new FormData(form).get('name') ?? '').trim();
    if (!name) return;
    void run(async () => {
      setMade((await call('', 'POST', { name })) as { name: string; key: string });
      setCopied(false);
      form.reset();
    });
  }

  if (failed && !data) {
    return (
      <MissingNote
        text={t.L('Could not load your keys. If this continues, sign in again.', 'មិនអាចផ្ទុកសោបានទេ។ បើនៅតែបន្ត សូមចូលគណនីម្ដងទៀត។')}
        action={t.L('Try again', 'សាកម្ដងទៀត')}
        onRetry={() => void load()}
      />
    );
  }
  if (!data) return <LoadingLines lines={2} label={t.L('Loading keys…', 'កំពុងផ្ទុកសោ…')} />;

  const day = (value: string) =>
    new Intl.DateTimeFormat(lang === 'kh' ? 'km-KH' : 'en-GB', { dateStyle: 'medium', timeZone: 'Asia/Phnom_Penh' }).format(new Date(value));

  return (
    <div className="space-y-4">
      {data.allowed ? (
        <p className="text-[14px] leading-relaxed">
          {t.L(`Used today: ${data.usedToday} of ${data.dailyLimit} requests.`, `បានប្រើថ្ងៃនេះ៖ ${t.digits(data.usedToday)} ក្នុងចំណោម ${t.digits(data.dailyLimit)} សំណើ។`)}
          {data.aiDailyLimit !== undefined && data.aiUsedToday !== undefined && ' ' + t.L(`AI answers: ${data.aiUsedToday} of ${data.aiDailyLimit}.`, `ចម្លើយ AI៖ ${t.digits(data.aiUsedToday)} ក្នុងចំណោម ${t.digits(data.aiDailyLimit)}។`)}
        </p>
      ) : (
        <p className="rounded-2xl bg-well p-4 text-[14px] leading-relaxed">
          {t.L('API access is part of the Business plan.', 'ការប្រើ API ស្ថិតក្នុងគម្រោង Business។')}
          {data.keys.length > 0 && ` ${t.L('Your keys do not work now.', 'សោរបស់អ្នកមិនដំណើរការទេឥឡូវនេះ។')}`}{' '}
          <Link href="/billing" className="font-medium text-accent hover:underline">{t.L('See plans', 'មើលគម្រោង')}</Link>
        </p>
      )}

      {made && (
        <div role="status" className="space-y-2.5 rounded-2xl border border-accent p-4">
          <p className="text-[14px] font-medium leading-relaxed">
            {t.L('Copy this key now. You cannot see it again.', 'សូមចម្លងសោនេះឥឡូវនេះ។ អ្នកមិនអាចមើលវាម្ដងទៀតបានទេ។')}
          </p>
          <code className="block select-all break-all rounded-xl bg-well p-3 font-mono text-[13px]">{made.key}</code>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary} onClick={() => void navigator.clipboard.writeText(made.key).then(() => setCopied(true), () => setCopied(false))}>
              {copied ? t.L('Copied', 'បានចម្លង') : t.L('Copy', 'ចម្លង')}
            </button>
            <button type="button" className={secondary} onClick={() => setMade(null)}>{t.L('I saved it', 'ខ្ញុំបានរក្សាទុកហើយ')}</button>
          </div>
        </div>
      )}

      {data.keys.length > 0 && (
        <ul className="divide-y divide-hair">
          {data.keys.map((key) => (
            <li key={key.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="break-words text-[14.5px] font-medium">{key.name}</p>
                <p className="text-[13px] leading-relaxed text-fg2">
                  <span className="font-mono">{key.prefix}…</span> · {t.L('Made', 'បង្កើត')} {day(key.createdAt)} ·{' '}
                  {key.lastUsedAt ? `${t.L('Last used', 'ប្រើចុងក្រោយ')} ${day(key.lastUsedAt)}` : t.L('Never used', 'មិនទាន់ប្រើ')}
                </p>
              </div>
              {removing === key.id ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    className={`${secondary} text-[var(--lvc-red)]`}
                    onClick={() =>
                      void run(async () => {
                        await call(`/${key.id}`, 'DELETE');
                        setRemoving(null);
                        setMade(null);
                      })
                    }
                  >
                    {t.L('Yes, delete it', 'បាទ/ចាស លុបវា')}
                  </button>
                  <button type="button" className={secondary} onClick={() => setRemoving(null)}>{t.L('Keep', 'រក្សាទុក')}</button>
                </div>
              ) : (
                <button type="button" aria-label={`${t.L('Delete', 'លុប')} ${key.name}`} className={secondary} onClick={() => setRemoving(key.id)}>
                  {t.L('Delete', 'លុប')}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {data.allowed && data.keys.length < data.maxKeys && (
        <form onSubmit={create} className="space-y-2">
          <label htmlFor="api-key-name" className="block text-[13.5px]">{t.L('Name for a new key, such as "Farm system"', 'ឈ្មោះសោថ្មី ដូចជា "ប្រព័ន្ធកសិដ្ឋាន"')}</label>
          <div className="flex flex-wrap gap-2">
            <input
              id="api-key-name"
              name="name"
              required
              maxLength={60}
              autoComplete="off"
              className="min-h-11 w-full min-w-0 flex-1 basis-44 rounded-xl border border-hair bg-surface px-3.5 text-[15px] text-fg focus:border-accent focus:outline-none"
            />
            <button type="submit" disabled={busy} className={primary}>{t.L('Create key', 'បង្កើតសោ')}</button>
          </div>
        </form>
      )}
      {error && <p role="alert" className="text-[13.5px] leading-relaxed text-[var(--lvc-red)]">{error}</p>}
    </div>
  );
}
