'use client';

import { useEffect, useRef, useState } from 'react';
import { env } from '@/config/env';
import { useLanguage } from '@/providers/LanguageProvider';
import type { Session } from '@/providers/AppStateProvider';

interface Props {
  /** Given only when the person asked for alerts. The server then saves this place for them. */
  locationCode?: string;
  preferredLang: string;
  disabled?: boolean;
  /** When provided, links Telegram to the currently signed-in account instead of switching sessions. */
  authToken?: string;
  onSuccess?: (session: Session) => void;
  onLinked?: () => void;
  onError: (msg: string) => void;
}

interface StartResponse {
  token: string;
  botUsername: string;
  deepLink: string;
  matchCode?: string;
  expiresInSeconds: number;
}

interface StatusResponse {
  status: 'PENDING' | 'APPROVED' | 'LINKED' | 'FAILED' | 'EXPIRED';
  token?: string;
  userId?: number;
  fullName?: string;
  message?: string;
}

/**
 * Telegram Bot Deep-Link Login (t.me/CambodiaWeatherAlertBot?start=login_<token>).
 * Works reliably on all phones & PCs without relying on oauth.telegram.org SMS/service delivery.
 */
export function TelegramLoginButton({
  locationCode,
  preferredLang,
  disabled = false,
  authToken,
  onSuccess,
  onLinked,
  onError,
}: Props) {
  const { t } = useLanguage();
  const [starting, setStarting] = useState(false);
  const [pending, setPending] = useState<StartResponse | null>(null);
  const callbacksRef = useRef({ onSuccess, onLinked, onError, t });
  callbacksRef.current = { onSuccess, onLinked, onError, t };

  useEffect(() => {
    if (!pending) return;
    let active = true;

    const poll = async () => {
      try {
        const res = await fetch(`${env.apiUrl}/auth/telegram/status/${encodeURIComponent(pending.token)}`, {
          cache: 'no-store',
        });
        if (!res.ok || !active) return;
        const data = (await res.json()) as StatusResponse;
        if (!active) return;

        if (data.status === 'LINKED') {
          setPending(null);
          callbacksRef.current.onLinked?.();
        } else if (data.status === 'APPROVED' && data.token && typeof data.userId === 'number') {
          setPending(null);
          callbacksRef.current.onSuccess?.({
            token: data.token,
            userId: data.userId,
            fullName: data.fullName || 'Telegram User',
          });
        } else if (data.status === 'FAILED') {
          setPending(null);
          callbacksRef.current.onError(
            data.message ||
              callbacksRef.current.t.L(
                'Could not link Telegram account.',
                'មិនអាចភ្ជាប់គណនី Telegram បានទេ។',
              ),
          );
        } else if (data.status === 'EXPIRED') {
          setPending(null);
          callbacksRef.current.onError(
            callbacksRef.current.t.L(
              'Telegram login link expired. Please try again.',
              'តំណភ្ជាប់ចូលគណនី Telegram ផុតកំណត់ហើយ។ សូមសាកម្ដងទៀត។',
            ),
          );
        }
      } catch {
        /* ignore transient poll error */
      }
    };

    const id = window.setInterval(() => void poll(), 2000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [pending]);

  async function startTelegramLogin() {
    setStarting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await fetch(`${env.apiUrl}/auth/telegram/start`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ locationCode, preferredLang }),
        cache: 'no-store',
      });
      if (!res.ok) {
        let msg = t.L('Could not start Telegram login. Please try again.', 'មិនអាចចាប់ផ្ដើមការចូលគណនីតាម Telegram បានទេ។');
        try {
          const err = (await res.json()) as { detail?: string; message?: string };
          if (err.detail) msg = err.detail;
          else if (err.message) msg = err.message;
        } catch {
          /* ignore */
        }
        throw new Error(msg);
      }
      const data = (await res.json()) as StartResponse;
      setPending(data);
      window.open(data.deepLink, '_blank', 'noopener,noreferrer');
    } catch (err) {
      onError(err instanceof Error ? err.message : t.L('Telegram login failed.', 'ការចូលគណនីតាម Telegram បរាជ័យ។'));
    } finally {
      setStarting(false);
    }
  }

  if (pending) {
    return (
      <div className="w-full space-y-2.5 rounded-2xl border border-[#2AABEE]/30 bg-[#2AABEE]/8 p-4 text-center">
        <div className="flex items-center justify-center gap-2 text-[13.5px] font-semibold leading-relaxed text-fg">
          <span className="inline-block size-3.5 animate-spin rounded-full border-2 border-[#2AABEE] border-t-transparent" />
          <span>{t.L('Waiting for Telegram…', 'កំពុងរង់ចាំការបញ្ជាក់ក្នុង Telegram…')}</span>
        </div>
        <p className="text-[12.5px] leading-relaxed text-fg2">
          {t.L(
            `Tap "Start" in @${pending.botUsername}. Then press Yes if Telegram shows this same code:`,
            `ចុច "Start" ក្នុង @${pending.botUsername}។ បន្ទាប់មកចុច «បាទ/ចាស» បើ Telegram បង្ហាញលេខកូដដូចគ្នានេះ៖`,
          )}
        </p>
        {pending.matchCode && (
          <p className="text-[26px] font-semibold leading-snug tracking-[0.25em] text-fg tabular-nums">{pending.matchCode}</p>
        )}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
          <a
            href={pending.deepLink}
            target="_blank"
            rel="noopener noreferrer"
            className="v2-press inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#2AABEE] px-4 py-1.5 text-[13px] font-medium leading-relaxed text-white transition-opacity hover:opacity-95"
          >
            {t.L('Open Telegram', 'បើក Telegram')} ↗
          </a>
          <button
            type="button"
            onClick={() => setPending(null)}
            className="v2-press min-h-9 rounded-full bg-well px-4 py-1.5 text-[13px] font-medium leading-relaxed text-fg2 transition-colors hover:text-fg"
          >
            {t.L('Cancel', 'បោះបង់')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled || starting}
      onClick={() => void startTelegramLogin()}
      className="v2-press flex min-h-11 w-full items-center justify-center gap-2.5 rounded-full border border-hair bg-surface px-4 py-2 text-[14px] font-medium leading-relaxed text-fg transition-colors hover:border-accent/40 hover:bg-well disabled:opacity-60"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="shrink-0 text-[#2AABEE]">
        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
      </svg>
      <span>
        {starting
          ? t.L('Opening Telegram…', 'កំពុងបើក Telegram…')
          : t.L('Continue with Telegram', 'បន្តជាមួយ Telegram')}
      </span>
    </button>
  );
}
