'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { useLanguage } from '@/providers/LanguageProvider';

type Request = <T>(path: string, body?: object) => Promise<T>;

const field =
  'min-h-11 w-full rounded-xl border border-hair bg-surface px-3.5 text-[15px] text-fg placeholder:text-fg2 focus:border-accent focus:outline-none';
const primary =
  'v2-press min-h-11 rounded-full bg-accent px-5 text-[14px] font-medium text-on-accent transition-opacity hover:opacity-95 disabled:opacity-50';
const secondary =
  'v2-press min-h-11 rounded-full border border-hair bg-surface px-4 text-[13.5px] font-medium text-fg transition-colors hover:bg-well disabled:opacity-50';

/** Runs one action at a time and keeps its message beside the form that caused it. */
function useAction() {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null);
  async function run(action: () => Promise<string | void>) {
    setBusy(true);
    setMessage(null);
    try {
      const text = await action();
      if (text) setMessage({ text, bad: false });
    } catch (err) {
      setMessage({ text: err instanceof Error ? err.message : t.L('Please try again.', 'សូមសាកម្ដងទៀត។'), bad: true });
    } finally {
      setBusy(false);
    }
  }
  const note: ReactNode = message && (
    <p role={message.bad ? 'alert' : 'status'} className={`text-[13px] leading-relaxed ${message.bad ? 'text-[var(--lvc-red)]' : 'text-fg2'}`}>
      {message.text}
    </p>
  );
  return { busy, run, note };
}

export function ForgotPassword({ request, onDone }: { request: Request; onDone: () => void }) {
  const { t } = useLanguage();
  const { busy, run, note } = useAction();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [changed, setChanged] = useState(false);

  function send(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      await request('/auth/password/forgot', { email: email.trim() });
      setSent(true);
      return t.L(
        'If this email has an account, a code is on its way. It works for 15 minutes.',
        'បើអ៊ីមែលនេះមានគណនី លេខកូដកំពុងត្រូវបានផ្ញើ។ លេខកូដប្រើបាន ១៥ នាទី។',
      );
    });
  }

  function change(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    void run(async () => {
      await request('/auth/password/reset', {
        email: email.trim(),
        code: String(data.get('code') ?? '').trim(),
        password: String(data.get('newPassword') ?? ''),
      });
      setChanged(true);
      return t.L('Password changed. You can sign in now.', 'បានប្តូរពាក្យសម្ងាត់។ អ្នកអាចចូលគណនីបានហើយ។');
    });
  }

  return (
    <section
      aria-label={t.L('Reset password', 'ប្តូរពាក្យសម្ងាត់')}
      className="mt-4 space-y-3 rounded-2xl border border-hair bg-well/70 p-4"
    >
      <h2 className="text-[15px] font-semibold text-fg">{t.L('Reset password', 'ប្តូរពាក្យសម្ងាត់')}</h2>
      {changed ? (
        <button type="button" onClick={onDone} className={secondary}>
          {t.L('Close', 'បិទ')}
        </button>
      ) : sent ? (
        <form key="change" onSubmit={change} className="space-y-2.5">
          <label className="block space-y-1 text-[13px] text-fg">
            <span>{t.L('Code from the email', 'លេខកូដក្នុងអ៊ីមែល')}</span>
            <input name="code" required inputMode="numeric" autoComplete="one-time-code" maxLength={12} className={field} />
          </label>
          <label className="block space-y-1 text-[13px] text-fg">
            <span>{t.L('New password (at least 10 characters)', 'ពាក្យសម្ងាត់ថ្មី (យ៉ាងតិច ១០ តួ)')}</span>
            <input name="newPassword" type="password" required minLength={10} maxLength={72} autoComplete="new-password" className={field} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className={primary}>
              {t.L('Change password', 'ប្តូរពាក្យសម្ងាត់')}
            </button>
            <button type="button" disabled={busy} onClick={() => setSent(false)} className={secondary}>
              {t.L('Send again', 'ផ្ញើម្ដងទៀត')}
            </button>
          </div>
        </form>
      ) : (
        <form key="send" onSubmit={send} className="space-y-2.5">
          <label className="block space-y-1 text-[13px] text-fg">
            <span>{t.L('Email of your account', 'អ៊ីមែលនៃគណនីរបស់អ្នក')}</span>
            <input type="email" required maxLength={150} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
          </label>
          <button type="submit" disabled={busy} className={primary}>
            {t.L('Send me a code', 'ផ្ញើលេខកូដមកខ្ញុំ')}
          </button>
          <p className="text-[12.5px] leading-relaxed text-fg2">
            {t.L(
              'No email on your account? Sign in with Telegram if you linked it.',
              'គណនីគ្មានអ៊ីមែល? សូមចូលតាម Telegram បើអ្នកបានភ្ជាប់រួច។',
            )}
          </p>
        </form>
      )}
      {note}
    </section>
  );
}

export function ConfirmEmail({ request, codeSent, onConfirmed }: { request: Request; codeSent: boolean; onConfirmed: () => void }) {
  const { t } = useLanguage();
  const { busy, run, note } = useAction();
  const [sent, setSent] = useState(false);

  function confirm(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get('code') ?? '').trim();
    void run(async () => {
      await request('/auth/email/verify', { code });
      onConfirmed();
    });
  }

  return (
    <div className="mt-3 space-y-2.5 border-t border-hair pt-3">
      <p className="text-[13px] leading-relaxed text-fg">
        {codeSent || sent
          ? t.L('We sent a code to your email. Enter it here to confirm the address.', 'យើងបានផ្ញើលេខកូដទៅអ៊ីមែលរបស់អ្នក។ សូមបញ្ចូលនៅទីនេះដើម្បីបញ្ជាក់អ៊ីមែល។')
          : t.L('Confirm your email before turning on email alerts.', 'សូមបញ្ជាក់អ៊ីមែលរបស់អ្នក មុនបើកការជូនដំណឹងតាមអ៊ីមែល។')}
      </p>
      {(codeSent || sent) && (
        <form onSubmit={confirm} className="flex flex-col gap-2 sm:flex-row">
          <input
            name="code"
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={12}
            aria-label={t.L('Code from the email', 'លេខកូដក្នុងអ៊ីមែល')}
            placeholder={t.L('Code', 'លេខកូដ')}
            className={field}
          />
          <button type="submit" disabled={busy} className={`${primary} shrink-0`}>
            {t.L('Confirm', 'បញ្ជាក់')}
          </button>
        </form>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() =>
          void run(async () => {
            await request('/auth/email/code', {});
            setSent(true);
          })
        }
        className={secondary}
      >
        {codeSent || sent ? t.L('Send again', 'ផ្ញើម្ដងទៀត') : t.L('Send me a code', 'ផ្ញើលេខកូដមកខ្ញុំ')}
      </button>
      {note}
    </div>
  );
}

export function AccountData({ request, onSignedOut }: { request: Request; onSignedOut: () => void }) {
  const { t } = useLanguage();
  const { busy, run, note } = useAction();
  const [deleting, setDeleting] = useState(false);
  const [typed, setTyped] = useState('');

  return (
    <section className="glass-card col-span-full space-y-3 rounded-[28px] p-5 text-fg">
      <h2 className="text-[17px] font-medium leading-snug">{t.L('Account and data', 'គណនី និងទិន្នន័យ')}</h2>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void run(async () => {
              await request('/auth/account/sign-out-everywhere', {});
              onSignedOut();
            })
          }
          className={secondary}
        >
          {t.L('Sign out on all devices', 'ចាកចេញពីគ្រប់ឧបករណ៍')}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void run(async () => {
              const data = await request<unknown>('/auth/account/export');
              const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
              const link = document.createElement('a');
              link.href = url;
              link.download = 'my-weather-account.json';
              link.click();
              setTimeout(() => URL.revokeObjectURL(url), 10_000);
            })
          }
          className={secondary}
        >
          {t.L('Download my data', 'ទាញយកទិន្នន័យរបស់ខ្ញុំ')}
        </button>
        <button
          type="button"
          disabled={busy}
          aria-expanded={deleting}
          onClick={() => setDeleting((v) => !v)}
          className={`${secondary} text-[var(--lvc-red)]`}
        >
          {t.L('Delete my account', 'លុបគណនីរបស់ខ្ញុំ')}
        </button>
      </div>
      {deleting && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await request('/auth/account/delete', { confirm: 'DELETE' });
              onSignedOut();
            });
          }}
          className="space-y-2.5 rounded-2xl border border-hair bg-well/70 p-4"
        >
          <p className="text-[13.5px] leading-relaxed">
            {t.L(
              'This removes your name, email, phone, Telegram link, saved places and AI questions. Any paid plan ends. It cannot be undone. Payment records stay, without your name.',
              'សកម្មភាពនេះលុបឈ្មោះ អ៊ីមែល លេខទូរស័ព្ទ ការភ្ជាប់ Telegram ទីតាំងដែលបានរក្សាទុក និងសំណួរ AI របស់អ្នក។ គម្រោងដែលបានបង់ប្រាក់នឹងបញ្ចប់។ មិនអាចយកមកវិញបានទេ។ កំណត់ត្រាបង់ប្រាក់នៅរក្សាទុក ដោយគ្មានឈ្មោះអ្នក។',
            )}
          </p>
          <label className="block space-y-1 text-[13px]">
            <span>{t.L('Type DELETE to confirm', 'វាយពាក្យ DELETE ដើម្បីបញ្ជាក់')}</span>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" className={field} />
          </label>
          <button
            type="submit"
            disabled={busy || typed.trim() !== 'DELETE'}
            className="v2-press min-h-11 rounded-full bg-[var(--lvc-red)] px-5 text-[14px] font-medium text-white disabled:opacity-40"
          >
            {t.L('Delete for ever', 'លុបជារៀងរហូត')}
          </button>
        </form>
      )}
      {note}
    </section>
  );
}
