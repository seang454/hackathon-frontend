'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '@/providers/LanguageProvider';
import { useAppState, type Session } from '@/providers/AppStateProvider';
import { env } from '@/config/env';
import { useResource } from '@/hooks/useResource';
import { useCommune } from '@/hooks/useWeatherData';
import { IconBell, IconPin, IconSparkles, IconUser } from '@/components/ui/Icons';

type Favorite = { id: number; locationCode: string; label: string };
type Subscription = { id: number; userId: number; channel: string; locationCode: string; target: string };

export default function AccountPage() {
  const { lang, setLang, t } = useLanguage();
  const { session, setSession, communeCode, setCommuneCode } = useAppState();
  const place = useCommune(communeCode);
  const reduce = useReducedMotion();

  const [register, setRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const language = lang === 'kh' ? 'km' : 'en';

  async function request<T>(path: string, body?: object, remove = false): Promise<T> {
    const headers = new Headers();
    if (session) headers.set('Authorization', 'Bearer ' + session.token);
    if (body) headers.set('Content-Type', 'application/json');
    const res = await fetch(env.apiUrl + path, {
      method: remove ? 'DELETE' : body ? 'POST' : 'GET',
      headers,
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    if (res.status === 401 && session) setSession(null);
    if (!res.ok) {
      let msg = t.L('Request failed. Check your details and try again.', 'សូមពិនិត្យព័ត៌មាន រួចសាកម្ដងទៀត។');
      try {
        const errBody = (await res.json()) as { detail?: string; message?: string };
        if (errBody.detail) msg = errBody.detail;
        else if (errBody.message) msg = errBody.message;
      } catch {
        /* ignore non-JSON */
      }
      throw new Error(msg);
    }
    return remove ? (undefined as T) : res.json();
  }

  const favorites = useResource(session ? 'favorites:' + session.userId : null, () =>
    request<Favorite[]>('/auth/favorites'),
  );
  const subs = useResource(session ? 'subscriptions:' + session.userId : null, () =>
    request<Subscription[]>('/notifications/subscriptions'),
  );

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setErrorMsg(null);
    try {
      await action();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : t.L('Request failed. Check your details and try again.', 'សូមពិនិត្យព័ត៌មាន រួចសាកម្ដងទៀត។'),
      );
    } finally {
      setBusy(false);
    }
  }

  function handleAuth(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const identifier = String(data.get('identifier') ?? '').trim();
    const password = String(data.get('password') ?? '');
    const fullName = String(data.get('name') ?? '').trim();
    const telegramChatId = String(data.get('telegramChatId') ?? '').trim();

    void run(async () => {
      const payload = register
        ? {
            [identifier.includes('@') ? 'email' : 'phone']: identifier,
            password,
            fullName,
            preferredLang: language,
            ...(telegramChatId ? { telegramChatId } : {}),
          }
        : { identifier, password };

      const account = await request<Session>(register ? '/auth/register' : '/auth/login', payload);
      if (!account.token) {
        throw new Error(t.L('Authentication token was not returned.', 'មិនទទួលបានសញ្ញាសម្គាល់គណនីទេ។'));
      }
      setSession(account);
    });
  }

  function handleSubscribe(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    void run(async () => {
      await request('/notifications/subscribe', {
        locationCode: communeCode,
        language,
        channel: data.get('channel'),
        target: data.get('target'),
      });
      subs.retry();
    });
  }

  // Signed-in Account Dashboard
  if (session) {
    return (
      <div className="py-4">
        <div className="mx-auto max-w-4xl space-y-5">
          <section className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-[26px] p-5 sm:p-6">
            <div className="flex items-center gap-3.5">
              <span className="grid size-12 place-items-center rounded-2xl bg-accent text-on-accent shadow-sm">
                <IconUser size={22} />
              </span>
              <div>
                <h1 className="text-[22px] font-semibold leading-tight text-fg">{session.fullName}</h1>
                <p className="text-[14px] text-fg2">
                  {place.fresh && place.data ? t.pick(place.data.data) : communeCode}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/"
                className="v2-press inline-flex min-h-10 items-center rounded-xl bg-well px-4 text-[14px] font-semibold text-fg hover:bg-fg/10"
              >
                ← {t.L('Home', 'ទំព័រដើម')}
              </Link>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setSession(null);
                  setErrorMsg(null);
                }}
                className="v2-press min-h-10 rounded-xl border border-hair px-4 text-[14px] font-semibold text-fg hover:bg-well"
              >
                {t.L('Sign out', 'ចាកចេញ')}
              </button>
            </div>
          </section>

          {errorMsg && (
            <p role="alert" className="rounded-2xl bg-[var(--lvb-red)] px-4 py-3 text-[14px] font-medium text-[var(--lvc-red)]">
              {errorMsg}
            </p>
          )}

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Saved Favorites */}
            <section className="glass-card space-y-4 rounded-[26px] p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <IconPin size={19} className="text-accent" />
                <h2 className="text-[18px] font-semibold text-fg">
                  {t.L('Saved communes', 'ឃុំដែលបានរក្សាទុក')}
                </h2>
              </div>
              <button
                type="button"
                disabled={busy || !place.fresh}
                onClick={() =>
                  run(async () => {
                    await request('/auth/favorites', {
                      locationCode: communeCode,
                      label: t.pick(place.data!.data),
                    });
                    favorites.retry();
                  })
                }
                className="v2-press min-h-11 w-full rounded-xl bg-accent px-4 text-[15px] font-semibold text-on-accent disabled:opacity-50"
              >
                {t.L(
                  `Save ${place.fresh && place.data ? place.data.data.en : communeCode}`,
                  `រក្សាទុក ${place.fresh && place.data ? place.data.data.kh : communeCode}`,
                )}
              </button>
              <div className="space-y-2">
                {favorites.fresh && favorites.data?.length ? (
                  favorites.data.map((f) => (
                    <div key={f.id} className="flex items-center justify-between gap-2 rounded-xl bg-well px-3.5 py-2.5">
                      <button
                        type="button"
                        onClick={() => setCommuneCode(f.locationCode)}
                        className="truncate text-left text-[15px] font-medium text-fg hover:text-accent"
                      >
                        {f.label}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          run(async () => {
                            await request('/auth/favorites/' + f.id, undefined, true);
                            favorites.retry();
                          })
                        }
                        className="text-[13px] font-semibold text-fg2 hover:text-[var(--lvc-red)]"
                      >
                        {t.L('Remove', 'ដកចេញ')}
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-[14px] text-fg2">
                    {t.L('No saved communes yet.', 'មិនទាន់មានឃុំដែលបានរក្សាទុកទេ។')}
                  </p>
                )}
              </div>
            </section>

            {/* Alert Subscriptions */}
            <section className="glass-card space-y-4 rounded-[26px] p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <IconBell size={19} className="text-accent" />
                <h2 className="text-[18px] font-semibold text-fg">
                  {t.L('Weather alert subscriptions', 'ការជាវការព្រមានអាកាសធាតុ')}
                </h2>
              </div>
              <form onSubmit={handleSubscribe} className="grid gap-3">
                <select name="channel" className="min-h-11 w-full rounded-xl border border-hair bg-well px-3.5 text-[15px] text-fg">
                  <option value="EMAIL">Email</option>
                  <option value="TELEGRAM">Telegram</option>
                </select>
                <input
                  required
                  maxLength={255}
                  name="target"
                  placeholder={t.L('Your email or Telegram chat ID', 'អ៊ីមែល ឬ Telegram chat ID របស់អ្នក')}
                  className="min-h-11 w-full rounded-xl border border-hair bg-well px-3.5 text-[15px] text-fg placeholder:text-fg2"
                />
                <button
                  type="submit"
                  disabled={busy || !place.fresh}
                  className="v2-press min-h-11 rounded-xl bg-accent px-4 text-[15px] font-semibold text-on-accent disabled:opacity-50"
                >
                  {t.L('Subscribe for this commune', 'ជាវសម្រាប់ឃុំនេះ')}
                </button>
              </form>
              <div className="space-y-2">
                {subs.fresh &&
                  subs.data
                    ?.filter((s) => s.userId === session.userId)
                    .map((s) => (
                      <div key={s.id} className="flex items-center justify-between gap-2 rounded-xl bg-well px-3.5 py-2.5 text-[14px]">
                        <span className="truncate font-medium">
                          {s.channel} · {s.locationCode}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            run(async () => {
                              await request('/notifications/subscriptions/' + s.id, undefined, true);
                              subs.retry();
                            })
                          }
                          className="text-[13px] font-semibold text-fg2 hover:text-[var(--lvc-red)]"
                        >
                          {t.L('Unsubscribe', 'ឈប់ជាវ')}
                        </button>
                      </div>
                    ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  }

  const highlights = [
    { icon: IconPin, label: t.L('Save favorite communes across 25 provinces', 'រក្សាទុកឃុំសង្កាត់ទាំង ២៥ ខេត្ត') },
    { icon: IconBell, label: t.L('Instant Telegram & Email weather warnings', 'ទទួលការព្រមានភ្លាមៗតាម Telegram និង Email') },
    { icon: IconSparkles, label: t.L('Khmer Agri-AI grounded in 1,700+ reports', 'ជំនួយការ AI កសិកម្មផ្អែកលើឯកសារជាង ១,៧០០') },
  ];

  // Unauthenticated Split-Card Login / Register View
  return (
    <div className="flex min-h-[calc(100svh-40px)] items-center justify-center px-2 py-4 sm:px-4">
      <div className="glass-card relative grid w-full max-w-[1120px] overflow-hidden rounded-[30px] shadow-[0_24px_64px_-20px_rgb(8_28_38/0.38)] lg:grid-cols-[0.92fr_1.18fr]">
        {/* Left Branded Welcome Panel */}
        <div
          className="relative flex flex-col justify-between overflow-hidden p-8 text-white sm:p-10"
          style={{
            background: 'linear-gradient(150deg, #16849d 0%, #0f5f73 50%, #072d3b 100%)',
          }}
        >
          {/* Decorative glossy 3D spheres */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full opacity-30"
            style={{ background: 'radial-gradient(circle at 35% 35%, #8deaff, #0a4454)' }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-16 size-60 rounded-full opacity-40"
            style={{ background: 'radial-gradient(circle at 35% 30%, #56cfe6, #072d3a)' }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 right-6 size-32 rounded-full opacity-85 shadow-[0_14px_30px_rgba(0,0,0,0.3)]"
            style={{ background: 'radial-gradient(circle at 30% 25%, #7de2f4, #0c4d5e 70%, #062833 100%)' }}
          />

          {/* Top Brand Lockup */}
          <div className="relative z-10 flex items-center gap-2.5">
            <svg width="34" height="34" viewBox="0 0 30 30" aria-hidden="true" className="shrink-0 rounded-full ring-2 ring-white/25">
              <path d="M0 0h30v30H0z" fill="#0f5f73" />
              <circle cx="20.5" cy="9.5" r="3.8" fill="#ffd98a" />
              <path d="M0 19.5Q8 17.500 15 19T30 18.500V30H0z" fill="#a9dbe2" />
              <path d="M9.700 20.500l.5-10h1l.6 10zM10.700 3l1.200 3.200 3.300-.9-1.900 2.900 2.900 1.800-3.400.4.5 3.400-2.600-2.200-2.600 2.200.5-3.400-3.400-.4 2.900-1.800L6.200 5.300l3.300.9z" fill="#06222b" />
            </svg>
            <div>
              <p className="text-[15px] font-semibold leading-tight">{t.L('Cambodia weather', 'អាកាសធាតុកម្ពុជា')}</p>
              <p className="text-[11px] font-medium text-cyan-100/80">{t.L('Open Data × AI Platform', 'វេទិកាទិន្នន័យបើកចំហ × AI')}</p>
            </div>
          </div>

          {/* Center Headline & Feature Pills */}
          <div className="relative z-10 my-8 space-y-4">
            <div>
              <p className="text-[30px] font-bold leading-tight tracking-wide sm:text-[34px]">
                {t.L('WELCOME', 'សូមស្វាគមន៍')}
              </p>
              <p className="mt-1.5 text-[14px] leading-relaxed text-white/85">
                {t.L(
                  'Your live weather monitor and Khmer agricultural advisor in one place.',
                  'ប្រព័ន្ធតាមដានអាកាសធាតុផ្ទាល់ និងជំនួយការកសិកម្មខ្មែរនៅកន្លែងតែមួយ។',
                )}
              </p>
            </div>

            <ul className="space-y-2.5 pt-1">
              {highlights.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-[13px] font-medium text-white/95 backdrop-blur-md"
                >
                  <Icon size={16} className="shrink-0 text-cyan-200" />
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="relative z-10 text-[12px] text-cyan-100/70">
            {t.L('Live DataEF · Open-Meteo · pgvector RAG', 'ទិន្នន័យផ្ទាល់ DataEF · Open-Meteo · AI RAG')}
          </p>
        </div>

        {/* Right Frosted Form Panel */}
        <div className="relative flex flex-col justify-between bg-surface/85 p-6 backdrop-blur-2xl sm:p-10 lg:px-14 lg:py-11">
          {/* Top utility bar: Back + Language toggle */}
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/"
              className="v2-press inline-flex min-h-9 items-center gap-1 rounded-full bg-well px-3.5 text-[13px] font-semibold text-fg hover:bg-fg/10"
            >
              ← {t.L('Home', 'ទំព័រដើម')}
            </Link>
            <button
              type="button"
              onClick={() => setLang(lang === 'kh' ? 'en' : 'kh')}
              className="v2-press min-h-9 rounded-full bg-well px-3.5 text-[13px] font-semibold text-fg hover:bg-fg/10"
            >
              {lang === 'kh' ? 'EN' : 'ខ្មែរ'}
            </button>
          </div>

          <div className="my-6">
            {/* Mode Switcher Tabs */}
            <div className="mb-6 grid grid-cols-2 gap-1 rounded-2xl bg-well p-1">
              <button
                type="button"
                onClick={() => {
                  setRegister(false);
                  setErrorMsg(null);
                }}
                className={`min-h-10 rounded-xl text-[14px] font-semibold transition-all ${
                  !register ? 'bg-surface text-accent shadow-sm' : 'text-fg2 hover:text-fg'
                }`}
              >
                {t.L('Sign in', 'ចូលគណនី')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRegister(true);
                  setErrorMsg(null);
                }}
                className={`min-h-10 rounded-xl text-[14px] font-semibold transition-all ${
                  register ? 'bg-surface text-accent shadow-sm' : 'text-fg2 hover:text-fg'
                }`}
              >
                {t.L('Create account', 'បង្កើតគណនី')}
              </button>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={register ? 'register' : 'login'}
                initial={reduce ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                <h1 className="text-[26px] font-bold tracking-[-0.02em] text-fg">
                  {register ? t.L('Create your account', 'បង្កើតគណនីថ្មី') : t.L('Welcome back', 'សូមស្វាគមន៍ការត្រឡប់មកវិញ')}
                </h1>
                <p className="mt-1 text-[14px] text-fg2">
                  {register
                    ? t.L('Enter your details below to get started', 'បំពេញព័ត៌មានខាងក្រោមដើម្បីចាប់ផ្ដើម')
                    : t.L('Sign in with your email or phone to continue', 'ចូលគណនីដោយប្រើអ៊ីមែល ឬលេខទូរស័ព្ទ')}
                </p>

                {errorMsg && (
                  <p
                    role="alert"
                    className="mt-4 rounded-xl bg-[var(--lvb-red)] px-3.5 py-2.5 text-[13.5px] font-medium text-[var(--lvc-red)]"
                  >
                    {errorMsg}
                  </p>
                )}

                <form onSubmit={handleAuth} className="mt-5 space-y-3.5">
                  {register && (
                    <div className="space-y-1.5">
                      <label htmlFor="auth-name" className="block text-[13px] font-semibold text-fg">
                        {t.L('Full name', 'ឈ្មោះពេញ')}
                      </label>
                      <div className="flex min-h-12 items-center gap-3 rounded-xl border border-hair bg-surface px-3.5 shadow-xs transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
                        <IconUser size={18} className="shrink-0 text-fg2" />
                        <input
                          id="auth-name"
                          name="name"
                          autoComplete="name"
                          placeholder={t.L('e.g. Sok Dara', 'ឧ. សុខ តារា')}
                          required
                          className="w-full bg-transparent text-[15px] text-fg placeholder:text-fg2/70 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="auth-id" className="block text-[13px] font-semibold text-fg">
                      {t.L('Email or phone', 'អ៊ីមែល ឬលេខទូរស័ព្ទ')}
                    </label>
                    <div className="flex min-h-12 items-center gap-3 rounded-xl border border-hair bg-surface px-3.5 shadow-xs transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
                      <IconUser size={18} className="shrink-0 text-fg2" />
                      <input
                        id="auth-id"
                        name="identifier"
                        autoComplete="username"
                        placeholder={t.L('name@example.com or 012 345 678', 'name@example.com ឬ 012 345 678')}
                        required
                        className="w-full bg-transparent text-[15px] text-fg placeholder:text-fg2/70 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="auth-pass" className="block text-[13px] font-semibold text-fg">
                      {t.L('Password', 'ពាក្យសម្ងាត់')}
                    </label>
                    <div className="flex min-h-12 items-center gap-3 rounded-xl border border-hair bg-surface px-3.5 shadow-xs transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        className="shrink-0 text-fg2"
                      >
                        <rect x="4" y="11" width="16" height="10" rx="2" />
                        <path d="M8 11V7a4 4 0 018 0v4" />
                      </svg>
                      <input
                        id="auth-pass"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        minLength={register ? 6 : 1}
                        autoComplete={register ? 'new-password' : 'current-password'}
                        placeholder={register ? t.L('At least 6 characters', 'យ៉ាងតិច ៦ តួអក្សរ') : '••••••••'}
                        required
                        className="w-full bg-transparent text-[15px] text-fg placeholder:text-fg2/70 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="shrink-0 rounded-lg px-2 py-1 text-[12px] font-bold tracking-wide text-accent hover:bg-well"
                      >
                        {showPassword ? t.L('HIDE', 'លាក់') : t.L('SHOW', 'បង្ហាញ')}
                      </button>
                    </div>
                  </div>

                  {register && (
                    <div className="space-y-1.5">
                      <label htmlFor="auth-tg" className="block text-[13px] font-semibold text-fg">
                        {t.L('Telegram Chat ID', 'Telegram Chat ID')}{' '}
                        <span className="font-normal text-fg2">({t.L('optional', 'មិនបាច់ក៏បាន')})</span>
                      </label>
                      <div className="flex min-h-12 items-center gap-3 rounded-xl border border-hair bg-surface px-3.5 shadow-xs transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
                        <IconBell size={18} className="shrink-0 text-fg2" />
                        <input
                          id="auth-tg"
                          name="telegramChatId"
                          placeholder={t.L('For instant Telegram weather alerts', 'សម្រាប់ទទួលការព្រមានតាម Telegram')}
                          className="w-full bg-transparent text-[15px] text-fg placeholder:text-fg2/70 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="v2-press mt-2 min-h-12 w-full rounded-xl bg-accent text-[15px] font-semibold text-on-accent shadow-[0_8px_20px_-6px_rgb(15_95_115/0.55)] transition-opacity hover:opacity-95 disabled:opacity-50"
                  >
                    {busy
                      ? t.L('Please wait…', 'សូមរង់ចាំ…')
                      : register
                        ? t.L('Create account', 'បង្កើតគណនី')
                        : t.L('Sign in', 'ចូលគណនី')}
                  </button>
                </form>
              </motion.div>
            </AnimatePresence>
          </div>

          <p className="text-center text-[12px] text-fg2">
            {register ? t.L('Already have an account?', 'មានគណនីរួចហើយ?') : t.L("Don't have an account?", 'មិនទាន់មានគណនី?')}{' '}
            <button
              type="button"
              onClick={() => {
                setRegister((v) => !v);
                setErrorMsg(null);
              }}
              className="font-semibold text-accent underline underline-offset-4 hover:opacity-80"
            >
              {register ? t.L('Sign in', 'ចូលគណនី') : t.L('Sign up', 'បង្កើតគណនី')}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
