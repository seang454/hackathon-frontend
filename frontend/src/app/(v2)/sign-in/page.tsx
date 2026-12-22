'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/providers/LanguageProvider';

type Session = { bot: string | null; user: { id: string; name: string } | null };

declare global {
  interface Window {
    wfcTelegramLogin?: (payload: unknown) => void;
  }
}

export default function SignInPage() {
  const { t } = useLanguage();
  const [session, setSession] = useState<Session>();
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const abort = new AbortController();
    fetch('/auth-api/session', { cache: 'no-store', signal: abort.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Could not load the sign-in status.');
        return response.json() as Promise<Session>;
      })
      .then((data) => { if (!abort.signal.aborted) setSession(data); })
      .catch(() => { if (!abort.signal.aborted) setError(true); });
    return () => abort.abort();
  }, [attempt]);

  async function updateSession(action: 'telegram' | 'logout', payload?: unknown) {
    setBusy(true);
    setError(false);
    try {
      const response = await fetch(`/auth-api/${action}`, {
        method: 'POST',
        ...(action === 'telegram' && {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error('Could not update the sign-in session.');
      setSession(await response.json() as Session);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  const buttonClass = 'v2-press min-h-11 rounded-xl bg-accent px-4 py-2 font-semibold text-on-accent disabled:opacity-60';
  return (
    <section className="mx-auto mt-6 max-w-md rounded-[24px] bg-surface p-6 shadow-[var(--c-shadow)] sm:p-8">
      <h1 className="text-2xl font-semibold">{session?.user ? t.L('Your account', 'គណនីរបស់អ្នក') : t.L('Sign in', 'ចូលគណនី')}</h1>
      <div className="mt-5 space-y-4">
        {error && (
          <div role="alert" className="space-y-2">
            <p>{t.L('Could not complete sign-in. Please try again.', 'មិនអាចចូលគណនីបានទេ។ សូមព្យាយាមម្ដងទៀត។')}</p>
            <button type="button" className="min-h-11 text-accent underline" onClick={() => {
              setError(false);
              setAttempt((value) => value + 1);
            }}>{t.L('Try again', 'ព្យាយាមម្ដងទៀត')}</button>
          </div>
        )}
        {session?.user ? (
          <>
            <p className="break-words">{t.L('Signed in as', 'បានចូលគណនីជា')} {session.user.name}</p>
            <button type="button" className={buttonClass} disabled={busy} onClick={() => void updateSession('logout')}>
              {t.L('Sign out', 'ចាកចេញពីគណនី')}
            </button>
          </>
        ) : session?.bot ? (
          <>
            <p className="text-fg2">{t.L('Enter your phone number in Telegram’s popup to confirm your sign-in.', 'បញ្ចូលលេខទូរសព្ទក្នុងផ្ទាំង Telegram ដើម្បីបញ្ជាក់ការចូលគណនី។')}</p>
            <TelegramWidget key={attempt} bot={session.bot} onLogin={(payload) => void updateSession('telegram', payload)} onError={() => setError(true)} />
          </>
        ) : session ? (
          <p className="text-fg2">{t.L('Telegram sign-in is unavailable right now.', 'មិនអាចចូលគណនីតាម Telegram បាននៅពេលនេះទេ។')}</p>
        ) : !error && (
          <p role="status">{t.L('Loading sign-in…', 'កំពុងផ្ទុកការចូលគណនី…')}</p>
        )}
        {busy && <p role="status">{t.L('Please wait…', 'សូមរង់ចាំ…')}</p>}
        <Link className="inline-flex min-h-11 items-center text-accent underline" href="/">
          {t.L('Back to weather', 'ត្រឡប់ទៅអាកាសធាតុ')}
        </Link>
      </div>
    </section>
  );
}

function TelegramWidget({ bot, onLogin, onError }: {
  bot: string;
  onLogin: (payload: unknown) => void;
  onError: () => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onLogin, onError });
  useEffect(() => { callbacks.current = { onLogin, onError }; }, [onLogin, onError]);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    window.wfcTelegramLogin = (payload) => callbacks.current.onLogin(payload);
    const script = document.createElement('script');
    script.src = 'https://telegram.org/js/telegram-widget.js?22';
    script.async = true;
    script.dataset.telegramLogin = bot;
    script.dataset.size = 'large';
    script.dataset.userpic = 'false';
    script.dataset.onauth = 'wfcTelegramLogin(user)';
    script.onerror = () => callbacks.current.onError();
    element.append(script);
    return () => {
      element.replaceChildren();
      delete window.wfcTelegramLogin;
    };
  }, [bot]);

  return <div className="min-h-11" ref={container} />;
}
