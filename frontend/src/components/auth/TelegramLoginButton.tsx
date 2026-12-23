'use client';

import { useEffect, useRef } from 'react';

export interface TelegramAuthUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
}

interface Props {
  botUsername?: string;
  onAuth: (user: TelegramAuthUser) => void;
  disabled?: boolean;
}

declare global {
  interface Window {
    __onTelegramWeatherAuth?: (user: TelegramAuthUser) => void;
  }
}

/**
 * Official Telegram Login Widget (https://core.telegram.org/widgets/login).
 * Requires linking the production HTTPS domain via @BotFather -> /setdomain.
 */
export function TelegramLoginButton({
  botUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || 'CambodiaWeatherAlertBot',
  onAuth,
  disabled = false,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onAuth);
  callbackRef.current = onAuth;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !botUsername) return;

    window.__onTelegramWeatherAuth = (user: TelegramAuthUser) => {
      callbackRef.current(user);
    };

    el.innerHTML = '';
    const script = document.createElement('script');
    script.src = 'https://telegram.org/js/telegram-widget.js?22';
    script.async = true;
    script.setAttribute('data-telegram-login', botUsername.replace(/^@/, ''));
    script.setAttribute('data-size', 'large');
    script.setAttribute('data-radius', '12');
    script.setAttribute('data-request-access', 'write');
    script.setAttribute('data-userpic', 'true');
    script.setAttribute('data-onauth', '__onTelegramWeatherAuth(user)');
    el.appendChild(script);

    return () => {
      el.innerHTML = '';
      if (window.__onTelegramWeatherAuth) {
        delete window.__onTelegramWeatherAuth;
      }
    };
  }, [botUsername]);

  return (
    <div
      className={`flex min-h-[44px] w-full items-center justify-center ${disabled ? 'pointer-events-none opacity-60' : ''}`}
    >
      <div ref={containerRef} className="flex items-center justify-center" />
    </div>
  );
}
