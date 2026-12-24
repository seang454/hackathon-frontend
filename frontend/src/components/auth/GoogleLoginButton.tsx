'use client';

import { useEffect, useRef } from 'react';

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    auto_select?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      shape?: 'rectangular' | 'pill';
      text?: 'signin_with' | 'signup_with' | 'continue_with';
      width?: number;
    },
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

interface Props {
  onCredential: (credential: string) => void;
  disabled?: boolean;
  text?: 'signin_with' | 'signup_with' | 'continue_with';
}

const GOOGLE_CLIENT_ID = (
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  '934917345284-f4k52okhad1hk182b01h5fctkm20kkif.apps.googleusercontent.com'
).trim();

/**
 * Official Google Identity Services button (renders automatically once NEXT_PUBLIC_GOOGLE_CLIENT_ID is set).
 */
export function GoogleLoginButton({ onCredential, disabled = false, text = 'continue_with' }: Props) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onCredential);
  callbackRef.current = onCredential;

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !containerRef.current) return;
    let cancelled = false;
    let lastWidth = 0;

    const render = () => {
      if (cancelled || !containerRef.current || !window.google?.accounts?.id) return;
      const measured = wrapperRef.current?.clientWidth || 360;
      const clamped = Math.max(240, Math.min(400, Math.floor(measured)));
      if (clamped === lastWidth && containerRef.current.childElementCount > 0) return;
      lastWidth = clamped;

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (res) => {
          if (res.credential) callbackRef.current(res.credential);
        },
      });
      containerRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(containerRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text,
        width: clamped,
      });
    };

    const observer =
      typeof ResizeObserver !== 'undefined' && wrapperRef.current
        ? new ResizeObserver(() => {
            if (window.google?.accounts?.id) render();
          })
        : null;
    if (observer && wrapperRef.current) observer.observe(wrapperRef.current);

    if (window.google?.accounts?.id) {
      render();
      return () => {
        cancelled = true;
        observer?.disconnect();
      };
    }

    const existing = document.querySelector<HTMLScriptElement>('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener('load', render);
      return () => {
        cancelled = true;
        observer?.disconnect();
        existing.removeEventListener('load', render);
      };
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = render;
    document.head.appendChild(script);

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [text]);

  if (!GOOGLE_CLIENT_ID) return null;

  return (
    <div ref={wrapperRef} className={`flex w-full justify-center ${disabled ? 'pointer-events-none opacity-60' : ''}`}>
      <div ref={containerRef} className="flex w-full justify-center" />
    </div>
  );
}
