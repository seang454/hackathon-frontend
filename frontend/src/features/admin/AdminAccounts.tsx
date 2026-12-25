'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { LoadingLines, MissingNote, SolidCard } from '@/components/ui/SolidCard';
import { Segmented } from '@/components/ui/Segmented';
import { env } from '@/config/env';
import { useLanguage } from '@/providers/LanguageProvider';

type Page<T> = { total: number; page: number; size: number; items: T[] };
type UserRow = {
  id: number;
  fullName: string;
  email: string | null;
  phone: string | null;
  emailVerified: boolean | null;
  telegramLinked: boolean;
  role: string;
  planCode: string | null;
  planEndsAt: string | null;
  createdAt: string;
};
type PaymentRow = {
  id: number;
  userId: number;
  fullName: string;
  contact: string | null;
  planCode: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
  paidAt: string | null;
  confirmedBy?: string | null;
  /** The buyer says they have paid and Bakong gives no answer. */
  buyerPaidAt?: string | null;
};
type Customer = {
  userId: number;
  fullName: string;
  contact: string | null;
  allowed: boolean;
  dailyLimit: number;
  usedToday: number;
  usedLast30Days: number;
  keys: { id: number; name: string; prefix: string; createdAt: string; lastUsedAt: string | null }[];
};

export const secondary = 'v2-press min-h-11 rounded-full border border-hair bg-surface px-4 text-[13.5px] font-medium text-fg hover:bg-well disabled:opacity-50';
export const row = 'flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 py-3';
export const badge = 'rounded-full bg-well px-2.5 py-0.5 text-[12px] font-medium text-fg2';

/** Loads one admin address. An answer that arrives after a newer request is ignored. */
export function useAdminList<T>(token: string, path: string) {
  const [state, setState] = useState<{ path: string; data: T | null; failed: boolean }>({ path: '', data: null, failed: false });
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${env.apiUrl}/admin/${path}`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
      signal: controller.signal,
      cache: 'no-store',
    })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json() as Promise<T>;
      })
      .then(
        (data) => !controller.signal.aborted && setState({ path, data, failed: false }),
        () => !controller.signal.aborted && setState({ path, data: null, failed: true }),
      );
    return () => controller.abort();
  }, [token, path, turn]);
  const reload = useCallback(() => setTurn((n) => n + 1), []);
  return { data: state.data, failed: state.failed, waiting: state.path !== path, reload };
}

export function AdminAccounts({ token }: { token: string }) {
  return (
    <>
      <Users token={token} />
      <Payments token={token} />
      <ApiCustomers token={token} />
    </>
  );
}

export function useDay(withTime = false) {
  const { lang } = useLanguage();
  const format = new Intl.DateTimeFormat(lang === 'kh' ? 'km-KH' : 'en-GB', { dateStyle: 'medium', timeStyle: withTime ? 'short' : undefined, timeZone: 'Asia/Phnom_Penh' });
  return (value: string, until?: string) => (until ? format.formatRange(new Date(value), new Date(until)) : format.format(new Date(value)));
}

export function Listing({ list, empty, children }: { list: { data: unknown; failed: boolean; reload: () => void }; empty: boolean; children: ReactNode }) {
  const { t } = useLanguage();
  if (list.failed) {
    return <MissingNote text={t.L('Could not load this list.', 'មិនអាចផ្ទុកបញ្ជីនេះបានទេ។')} action={t.L('Try again', 'សាកម្ដងទៀត')} onRetry={list.reload} />;
  }
  if (!list.data) return <LoadingLines lines={3} label={t.L('Loading…', 'កំពុងផ្ទុក…')} />;
  if (empty) return <p className="text-[14px] text-fg2">{t.L('Nothing found.', 'រកមិនឃើញអ្វីទេ។')}</p>;
  return children;
}

function Pager({ page, setPage }: { page: Page<unknown> | null; setPage: (n: number) => void }) {
  const { t } = useLanguage();
  if (!page || page.total <= page.size) return null;
  const last = Math.ceil(page.total / page.size) - 1;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3 text-[13.5px]">
      <button type="button" className={secondary} disabled={page.page <= 0} onClick={() => setPage(page.page - 1)}>{t.L('Previous', 'មុន')}</button>
      <span className="tabular-nums">{t.L(`Page ${page.page + 1} of ${last + 1}`, `ទំព័រ ${t.digits(page.page + 1)} នៃ ${t.digits(last + 1)}`)}</span>
      <button type="button" className={secondary} disabled={page.page >= last} onClick={() => setPage(page.page + 1)}>{t.L('Next', 'បន្ទាប់')}</button>
    </div>
  );
}

function Users({ token }: { token: string }) {
  const { t } = useLanguage();
  const day = useDay();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const list = useAdminList<Page<UserRow>>(token, `users?q=${encodeURIComponent(search)}&page=${page}`);
  return (
    <SolidCard title={t.L('Users', 'អ្នកប្រើប្រាស់')} note={list.data && t.L(`${list.data.total} found`, `រកឃើញ ${t.digits(list.data.total)}`)}>
      <form
        className="mb-3 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(String(new FormData(e.currentTarget).get('q') ?? '').trim());
          setPage(0);
        }}
      >
        <input
          name="q"
          type="search"
          maxLength={100}
          autoComplete="off"
          aria-label={t.L('Name, email, phone or number', 'ឈ្មោះ អ៊ីមែល ទូរស័ព្ទ ឬលេខសម្គាល់')}
          placeholder={t.L('Name, email, phone or number', 'ឈ្មោះ អ៊ីមែល ទូរស័ព្ទ ឬលេខសម្គាល់')}
          className="min-h-11 w-full min-w-0 flex-1 basis-44 rounded-xl border border-hair bg-surface px-3.5 text-[15px] text-fg placeholder:text-fg2 focus:border-accent focus:outline-none"
        />
        <button type="submit" className={secondary}>{t.L('Search', 'ស្វែងរក')}</button>
      </form>
      <Listing list={list} empty={list.data?.items.length === 0}>
        <ul aria-busy={list.waiting} className="divide-y divide-hair">
          {list.data?.items.map((u) => (
            <li key={u.id} className={row}>
              <div className="min-w-0">
                <p className="break-words text-[14.5px] font-medium">{u.fullName} <span className="font-normal text-fg2">#{u.id}</span></p>
                <p className="[overflow-wrap:anywhere] text-[13px] leading-relaxed text-fg2">
                  {u.email ?? u.phone ?? t.L('No email or phone', 'គ្មានអ៊ីមែល ឬទូរស័ព្ទ')} · {t.L('Joined', 'ចូលរួម')} {day(u.createdAt)}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {u.role === 'ROLE_ADMIN' && <span className={badge}>{t.L('Admin', 'អ្នកគ្រប់គ្រង')}</span>}
                {u.telegramLinked && <span className={badge}>Telegram</span>}
                {u.email && u.emailVerified && <span className={badge}>{t.L('Email confirmed', 'បានបញ្ជាក់អ៊ីមែល')}</span>}
                <span className={badge}>
                  {u.planCode && u.planEndsAt ? `${u.planCode} · ${t.L('until', 'ដល់')} ${day(u.planEndsAt)}` : 'FREE'}
                </span>
              </div>
            </li>
          ))}
        </ul>
        <Pager page={list.data} setPage={setPage} />
      </Listing>
    </SolidCard>
  );
}

function Payments({ token }: { token: string }) {
  const { t } = useLanguage();
  const day = useDay(true);
  const [asking, setAsking] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ id: number; text: string; top?: boolean } | null>(null);
  const [status, setStatus] = useState<'ALL' | 'PAID' | 'PENDING' | 'EXPIRED'>('ALL');
  const [page, setPage] = useState(0);
  const list = useAdminList<Page<PaymentRow>>(token, `payments?status=${status === 'ALL' ? '' : status}&page=${page}`);

  async function confirm({ id, buyerPaidAt }: PaymentRow) {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`${env.apiUrl}/admin/payments/${id}/confirm`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(15000),
      });
      // 409: Bakong or another administrator confirmed it first. Nothing was started twice.
      if (!res.ok && res.status !== 409) throw new Error(String(res.status));
      setMessage({
        id,
        // It was first in the list because of what the buyer said. Now it moves down, so the answer stays on top.
        top: !!buyerPaidAt,
        text: res.ok
          ? t.L('Confirmed. The plan has started.', 'បានបញ្ជាក់។ គម្រោងបានចាប់ផ្ដើមហើយ។')
          : t.L('This payment was already confirmed.', 'ការទូទាត់នេះត្រូវបានបញ្ជាក់រួចហើយ។'),
      });
      setAsking(null);
    } catch {
      setMessage({
        id,
        text: t.L(
          'No clear answer from the server. Look at the status in the list before you try again.',
          'មិនទទួលបានចម្លើយច្បាស់លាស់ពីម៉ាស៊ីនមេទេ។ សូមមើលស្ថានភាពក្នុងបញ្ជី មុនពេលសាកម្ដងទៀត។',
        ),
      });
    } finally {
      setBusy(false);
      list.reload();
    }
  }

  const labels: Record<string, string> = {
    PAID: t.L('Paid', 'បានបង់'),
    PENDING: t.L('Waiting', 'រង់ចាំ'),
    EXPIRED: t.L('Not paid', 'មិនបានបង់'),
  };
  return (
    <SolidCard title={t.L('Payments', 'ការទូទាត់')} note={list.data && t.L(`${list.data.total} found`, `រកឃើញ ${t.digits(list.data.total)}`)}>
      <div className="mb-3">
        <Segmented
          label={t.L('Payment status', 'ស្ថានភាពការទូទាត់')}
          value={status}
          onChange={(next) => {
            setStatus(next);
            setPage(0);
            setAsking(null);
            setMessage(null);
          }}
          options={[
            { value: 'ALL', label: t.L('All', 'ទាំងអស់') },
            { value: 'PAID', label: labels.PAID },
            { value: 'PENDING', label: labels.PENDING },
            { value: 'EXPIRED', label: labels.EXPIRED },
          ]}
        />
        <p className="mt-2 text-[13px] leading-relaxed text-fg2">
          {t.L(
            'When a buyer says they paid and Bakong gives no answer, the payment comes first here. Administrators with a linked Telegram account or a confirmed email also get a message.',
            'ពេលអ្នកទិញប្រាប់ថាបានបង់ហើយ តែ Bakong មិនឆ្លើយតប ការទូទាត់នោះបង្ហាញមុនគេនៅទីនេះ។ អ្នកគ្រប់គ្រងដែលបានភ្ជាប់ Telegram ឬបានបញ្ជាក់អ៊ីមែល ក៏ទទួលបានសារដែរ។',
          )}
        </p>
      </div>
      {message && (message.top || !list.data?.items.some((p) => p.id === message.id)) && (
        <p role="status" className="mb-2 text-[13.5px] font-medium">{t.L('Payment', 'ការទូទាត់លេខ')} {message.id}: {message.text}</p>
      )}
      <Listing list={list} empty={list.data?.items.length === 0}>
        <ul aria-busy={list.waiting} className="divide-y divide-hair">
          {list.data?.items.map((p) => (
            <li key={p.id} className={row}>
              <div className="min-w-0">
                <p className="break-words text-[14.5px] font-medium">{p.fullName} <span className="font-normal text-fg2">#{p.userId}</span></p>
                <p className="[overflow-wrap:anywhere] text-[13px] leading-relaxed text-fg2">
                  {t.L('Payment', 'ការទូទាត់លេខ')} {p.id} · {p.contact ? `${p.contact} · ` : ''}{p.planCode} · {t.L('Created', 'បង្កើតនៅ')} {day(p.createdAt)}
                  {p.paidAt && ` · ${labels.PAID} ${day(p.paidAt)}`}
                  {p.confirmedBy && ` · ${t.L('Confirmed by', 'បញ្ជាក់ដោយ')} ${p.confirmedBy}`}
                </p>
                {p.buyerPaidAt && (
                  <p className="mt-1 inline-block rounded-lg bg-[var(--lvb-yellow)] px-2.5 py-1 text-[13px] font-medium text-[var(--lvc-yellow)]">
                    {t.L('The buyer says they paid. Look for the money:', 'អ្នកទិញប្រាប់ថាបានបង់ហើយ។ សូមរកមើលប្រាក់៖')} {day(p.createdAt, p.buyerPaidAt)}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[14.5px] font-medium tabular-nums">{p.currency === 'USD' ? p.amount.toFixed(2) : p.amount} {p.currency}</span>
                <span className={badge}>{labels[p.status] ?? p.status}</span>
                {['PENDING', 'EXPIRED'].includes(p.status) && asking !== p.id && (
                  <button type="button" disabled={busy} className={secondary} aria-label={`${t.L('Confirm payment', 'បញ្ជាក់ការទូទាត់')} ${p.fullName}, ${day(p.createdAt)}`}
                    onClick={() => { setAsking(p.id); setMessage(null); }}>
                    {t.L('Confirm payment', 'បញ្ជាក់ការទូទាត់')}
                  </button>
                )}
              </div>
              {asking === p.id && ['PENDING', 'EXPIRED'].includes(p.status) && (
                <div className="w-full rounded-2xl bg-well px-3.5 py-3">
                  <p className="text-[13.5px] leading-relaxed">
                    {t.L(
                      `Did you see this ${p.amount} ${p.currency} in the shop's Bakong account, for this buyer? The plan starts at once and cannot be undone here. Use each transfer for one payment only.`,
                      `តើអ្នកបានឃើញប្រាក់ ${p.amount} ${p.currency} នេះពីអ្នកទិញម្នាក់នេះ ក្នុងគណនី Bakong របស់ហាងហើយឬនៅ? គម្រោងនឹងចាប់ផ្ដើមភ្លាមៗ ហើយមិនអាចត្រឡប់វិញនៅទីនេះបានទេ។ សូមប្រើប្រាក់ផ្ទេរមួយសម្រាប់ការទូទាត់តែមួយប៉ុណ្ណោះ។`,
                    )}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" disabled={busy} className={secondary} onClick={() => void confirm(p)}>
                      {t.L('Yes, I saw the money', 'បាទ/ចាស ខ្ញុំបានឃើញប្រាក់')}
                    </button>
                    <button type="button" disabled={busy} className={secondary} onClick={() => setAsking(null)}>{t.L('Not yet', 'មិនទាន់ទេ')}</button>
                  </div>
                </div>
              )}
              {message?.id === p.id && !message.top && <p role="status" className="w-full text-[13.5px] text-fg2">{message.text}</p>}
            </li>
          ))}
        </ul>
        <Pager page={list.data} setPage={setPage} />
      </Listing>
    </SolidCard>
  );
}

function ApiCustomers({ token }: { token: string }) {
  const { t } = useLanguage();
  const day = useDay();
  const list = useAdminList<Customer[]>(token, 'api-customers');
  const [asking, setAsking] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function cancel(id: number) {
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch(`${env.apiUrl}/admin/api-keys/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(15000),
      });
      // 404 means that the key is already gone, which is what was wanted.
      if (!res.ok && res.status !== 404) throw new Error(String(res.status));
      setAsking(null);
      list.reload();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SolidCard title={t.L('API customers', 'អតិថិជន API')} note={list.data && t.L(`${list.data.length} accounts`, `${t.digits(list.data.length)} គណនី`)}>
      <Listing list={list} empty={list.data?.length === 0}>
        <ul className="divide-y divide-hair">
          {list.data?.map((c) => (
            <li key={c.userId} className="py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="min-w-0 [overflow-wrap:anywhere] text-[14.5px] font-medium">
                  {c.fullName} <span className="font-normal text-fg2">#{c.userId}{c.contact ? ` · ${c.contact}` : ''}</span>
                </p>
                <p className="text-[13px] tabular-nums text-fg2">
                  {c.allowed
                    ? t.L(`Today ${c.usedToday} of ${c.dailyLimit}`, `ថ្ងៃនេះ ${t.digits(c.usedToday)} ក្នុងចំណោម ${t.digits(c.dailyLimit)}`)
                    : t.L('Plan ended, keys do not work', 'គម្រោងផុតកំណត់ សោមិនដំណើរការ')}{' '}
                  · {t.L(`30 days: ${c.usedLast30Days}`, `៣០ ថ្ងៃ៖ ${t.digits(c.usedLast30Days)}`)}
                </p>
              </div>
              <ul className="mt-2 space-y-2">
                {c.keys.map((key) => (
                  <li key={key.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-well px-3.5 py-2.5">
                    <p className="min-w-0 break-words text-[13.5px] leading-relaxed">
                      {key.name} · <span className="font-mono">{key.prefix}…</span> ·{' '}
                      {key.lastUsedAt ? `${t.L('Last used', 'ប្រើចុងក្រោយ')} ${day(key.lastUsedAt)}` : t.L('Never used', 'មិនទាន់ប្រើ')}
                    </p>
                    {asking === key.id ? (
                      <div className="flex flex-wrap gap-2">
                        <button type="button" disabled={busy} className={`${secondary} text-[var(--lvc-red)]`} onClick={() => void cancel(key.id)}>
                          {t.L('Yes, cancel it for good', 'បាទ/ចាស បិទវាជារៀងរហូត')}
                        </button>
                        <button type="button" className={secondary} onClick={() => setAsking(null)}>{t.L('Keep', 'រក្សាទុក')}</button>
                      </div>
                    ) : (
                      <button type="button" aria-label={`${t.L('Cancel key', 'បិទសោ')} ${key.name}`} className={secondary} onClick={() => setAsking(key.id)}>
                        {t.L('Cancel key', 'បិទសោ')}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Listing>
      {failed && <p role="alert" className="mt-2 text-[13.5px] text-[var(--lvc-red)]">{t.L('The key was not cancelled. Please try again.', 'សោមិនត្រូវបានបិទទេ។ សូមសាកម្ដងទៀត។')}</p>}
    </SolidCard>
  );
}
