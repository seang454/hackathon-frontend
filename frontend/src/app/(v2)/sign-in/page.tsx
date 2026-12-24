'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '@/providers/LanguageProvider';
import { useAppState, type Session } from '@/providers/AppStateProvider';
import { env } from '@/config/env';
import { useResource } from '@/hooks/useResource';
import { useCommune } from '@/hooks/useWeatherData';
import { TelegramLoginButton } from '@/components/auth/TelegramLoginButton';
import { GoogleLoginButton } from '@/components/auth/GoogleLoginButton';
import { TealPaperWaveBackdrop } from '@/components/auth/TealPaperWaveBackdrop';
import { SlidingPillTabs, DURATION_REVEAL, MOTION_EASE } from '@/components/motion';
import { IconBell, IconChevronRight, IconPin, IconSparkles, IconUser } from '@/components/ui/Icons';

type Favorite = { id: number; locationCode: string; label: string };
type Subscription = { id: number; userId: number; channel: string; locationCode: string; target: string };
type ProfileMe = {
  userId: number;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  telegramChatId?: string | null;
  role?: string | null;
  preferredLang?: string | null;
};
type BillingSub = { effectivePlan?: { code: string; nameEn: string; nameKh: string; aiDailyLimit: number } };

export default function AccountPage() {
  const router = useRouter();
  const { lang, setLang, t } = useLanguage();
  const { session, setSession, communeCode, setCommuneCode } = useAppState();
  const place = useCommune(communeCode);
  const reduce = useReducedMotion();

  const [register, setRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotHint, setShowForgotHint] = useState(false);
  const [autoSubscribe, setAutoSubscribe] = useState(true);
  const [showEmailConnect, setShowEmailConnect] = useState(false);
  const [connectEmailInput, setConnectEmailInput] = useState('');
  const [showTelegramConnect, setShowTelegramConnect] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const language = lang === 'kh' ? 'km' : 'en';

  async function request<T>(path: string, body?: object, remove = false, tokenOverride?: string): Promise<T> {
    const headers = new Headers();
    const bearer = tokenOverride ?? session?.token;
    if (bearer) headers.set('Authorization', 'Bearer ' + bearer);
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
      let msg = t.L("Couldn't complete that request. Check your details and try again.", 'មិនអាចដំណើរការបានទេ សូមពិនិត្យព័ត៌មាន រួចសាកម្ដងទៀត។');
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
  const profileMe = useResource(session ? 'profile-me:' + session.userId : null, () =>
    request<ProfileMe>('/auth/me'),
  );
  const billingSub = useResource(session ? 'profile-sub:' + session.userId : null, () =>
    request<BillingSub>('/billing/subscription'),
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
          : t.L("Couldn't complete that request. Check your details and try again.", 'មិនអាចដំណើរការបានទេ សូមពិនិត្យព័ត៌មាន រួចសាកម្ដងទៀត។'),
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

      if (register && autoSubscribe) {
        const subscribedChannels: string[] = [];
        if (identifier.includes('@')) {
          try {
            await request(
              '/notifications/subscribe',
              { locationCode: communeCode, language, channel: 'EMAIL', target: identifier },
              false,
              account.token,
            );
            subscribedChannels.push('Email');
          } catch {
            /* keep registration successful even if subscription fails */
          }
        }
        if (telegramChatId) {
          try {
            await request(
              '/notifications/subscribe',
              { locationCode: communeCode, language, channel: 'TELEGRAM', target: telegramChatId },
              false,
              account.token,
            );
            subscribedChannels.push('Telegram');
          } catch {
            /* keep registration successful even if subscription fails */
          }
        }
        if (subscribedChannels.length > 0) {
          setNoticeMsg(
            t.L(
              `Automatic weather alerts enabled via ${subscribedChannels.join(' & ')}!`,
              `បានបើកការព្រមានអាកាសធាតុស្វ័យប្រវត្តិតាម ${subscribedChannels.join(' និង ')} រួចរាល់!`,
            ),
          );
          subs.retry();
        }
      }
    });
  }

  function handleTelegramSuccess(account: Session) {
    setErrorMsg(null);
    setSession(account);
    setNoticeMsg(
      t.L(
        'Signed in with Telegram! Automatic Telegram weather alerts are now active.',
        'បានចូលគណនីតាម Telegram ជោគជ័យ! ការព្រមានអាកាសធាតុតាម Telegram ត្រូវបានបើកដោយស្វ័យប្រវត្តិ។',
      ),
    );
  }

  function handleGoogleLogin(credential: string) {
    void run(async () => {
      const account = await request<Session>('/auth/google', {
        credential,
        locationCode: communeCode,
        preferredLang: language,
      });
      if (!account.token) {
        throw new Error(t.L('Authentication token was not returned.', 'មិនទទួលបានសញ្ញាសម្គាល់គណនីទេ។'));
      }
      setSession(account);
      setNoticeMsg(
        t.L(
          'Signed in with Google! Automatic Email weather alerts are now active.',
          'បានចូលគណនីតាម Google ជោគជ័យ! ការព្រមានអាកាសធាតុតាម Email ត្រូវបានបើកដោយស្វ័យប្រវត្តិ។',
        ),
      );
    });
  }

  function handleGoogleLink(credential: string) {
    void run(async () => {
      await request('/auth/google/link', {
        credential,
        locationCode: communeCode,
        preferredLang: language,
      });
      setShowEmailConnect(false);
      setNoticeMsg(
        t.L(
          'Gmail connected! Automatic Email weather alerts are now active.',
          'បានភ្ជាប់ Gmail ជោគជ័យ! ការព្រមានអាកាសធាតុតាម Email ត្រូវបានបើកដោយស្វ័យប្រវត្តិ។',
        ),
      );
      profileMe.retry();
      subs.retry();
    });
  }

  function subscribeChannel(channel: 'EMAIL' | 'TELEGRAM', target: string) {
    const clean = target.trim();
    if (!clean) return;
    void run(async () => {
      await request('/notifications/subscribe', {
        locationCode: communeCode,
        language,
        channel,
        target: clean,
      });
      setShowEmailConnect(false);
      setConnectEmailInput('');
      setNoticeMsg(
        t.L(
          `${channel === 'EMAIL' ? 'Email' : 'Telegram'} alerts connected for this commune!`,
          `បានភ្ជាប់ការព្រមានតាម ${channel === 'EMAIL' ? 'Email' : 'Telegram'} សម្រាប់ឃុំនេះរួចរាល់!`,
        ),
      );
      subs.retry();
    });
  }

  function handleEmailConnectSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    subscribeChannel('EMAIL', connectEmailInput);
  }

  // Signed-in User Profile & Account Dashboard
  if (session) {
    const me = profileMe.data;
    const plan = billingSub.data?.effectivePlan;
    const initials = (me?.fullName || session.fullName || 'U')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('');
    const contactLine = me?.email || me?.phone || t.L('Verified account', 'គណនីបានផ្ទៀងផ្ទាត់');
    const locationLine =
      place.fresh && place.data
        ? `${t.pick(place.data.data)}, ${t.pick(place.data.data.province)}`
        : communeCode;
    const isAdmin = me?.role === 'ROLE_ADMIN';

    return (
      <div className="py-3">
        <div className="mx-auto max-w-[1180px] space-y-5">
          {/* Hero Profile Card */}
          <section className="glass-card overflow-hidden rounded-3xl">
            {/* Calm Monsoon-Teal Header Strip */}
            <div className="relative h-28 w-full bg-accent sm:h-32">
              <div className="relative z-10 flex items-center justify-between gap-2 p-4">
                <Link
                  href="/"
                  className="v2-press inline-flex min-h-9 items-center gap-1 rounded-full bg-white/85 px-3.5 text-[13px] font-semibold text-[#0f2236] shadow-xs backdrop-blur-md hover:bg-white"
                >
                  ← {t.L('Home', 'ទំព័រដើម')}
                </Link>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLang(lang === 'kh' ? 'en' : 'kh')}
                    className="v2-press min-h-9 rounded-full bg-white/85 px-3.5 text-[13px] font-semibold text-[#0f2236] shadow-xs backdrop-blur-md hover:bg-white"
                  >
                    {lang === 'kh' ? 'EN' : 'ខ្មែរ'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setSession(null);
                      setErrorMsg(null);
                    }}
                    className="v2-press min-h-9 rounded-full bg-white/85 px-3.5 text-[13px] font-semibold text-[#0f2236] shadow-xs backdrop-blur-md hover:bg-white"
                  >
                    {t.L('Sign out', 'ចាកចេញ')}
                  </button>
                </div>
              </div>
            </div>

            {/* Profile Body */}
            <div className="bg-surface/88 px-5 pb-6 backdrop-blur-2xl sm:px-8 sm:pb-8">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                {/* Left: Overlapping Avatar + Name + Contact + Action Pills */}
                <div>
                  <div className="-mt-12 mb-3 flex items-end gap-4 sm:-mt-14">
                    <div
                      className="grid size-24 shrink-0 place-items-center rounded-full border-4 border-surface text-[28px] font-bold text-white shadow-lg sm:size-28"
                      style={{
                        background: 'linear-gradient(145deg, #16849d 0%, #0f5f73 55%, #072d3b 100%)',
                      }}
                    >
                      {initials || <IconUser size={34} />}
                    </div>
                  </div>
                  <h1 className="text-[26px] font-semibold leading-[1.35] text-fg sm:text-[30px]">
                    {me?.fullName || session.fullName}
                  </h1>
                  <p className="mt-0.5 text-[14.5px] font-medium text-fg2">{contactLine}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[13.5px] text-fg2">
                    <IconPin size={14} className="text-accent" />
                    {locationLine}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <Link
                      href="/billing"
                      className="v2-press inline-flex min-h-10 items-center gap-1.5 rounded-full bg-fg px-5 text-[13.5px] font-semibold text-page shadow-xs hover:opacity-90"
                    >
                      <IconSparkles size={15} />
                      {t.L('Upgrade Plan', 'ដំឡើងគម្រោង')}
                    </Link>
                    <Link
                      href="/chat"
                      className="v2-press inline-flex min-h-10 items-center rounded-full border border-hair bg-surface px-5 text-[13.5px] font-semibold text-fg hover:bg-well"
                    >
                      {t.L('Open AI Chat', 'បើកជំនួយការ AI')}
                    </Link>
                    {isAdmin && (
                      <Link
                        href="/admin"
                        className="v2-press inline-flex min-h-10 items-center rounded-full border border-accent/30 bg-accent/10 px-4 text-[13.5px] font-semibold text-accent hover:bg-accent/15"
                      >
                        {t.L('Admin Console', 'ផ្ទាំងគ្រប់គ្រង')}
                      </Link>
                    )}
                  </div>
                </div>

                {/* Right: Current Plan & Role + Saved Communes Chips */}
                <div className="flex flex-col gap-4 lg:items-end lg:text-right">
                  <div>
                    <p className="text-[12px] font-medium text-fg2">
                      {t.L('Current plan & role', 'គម្រោង និងតួនាទីបច្ចុប្បន្ន')}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5 lg:justify-end">
                      <span className="rounded-full bg-well px-3.5 py-1 text-[13px] font-medium text-fg">
                        {plan
                          ? `${lang === 'kh' ? plan.nameKh : plan.nameEn} · ${t.digits(plan.aiDailyLimit)}/${t.L('day', 'ថ្ងៃ')}`
                          : t.L('Free Plan', 'គម្រោងឥតគិតថ្លៃ')}
                      </span>
                      {me?.role && (
                        <span className="rounded-full bg-accent/12 px-3 py-1 text-[12px] font-medium text-accent">
                          {me.role.replace('ROLE_', '')}
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="text-[12px] font-medium text-fg2">
                      {t.L('Quick communes', 'ឃុំសង្កាត់សំខាន់ៗ')}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5 lg:justify-end">
                      {favorites.fresh && favorites.data?.length ? (
                        favorites.data.slice(0, 5).map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setCommuneCode(f.locationCode)}
                            className="v2-press rounded-full bg-well px-3 py-1 text-[12.5px] font-medium text-fg hover:bg-accent hover:text-on-accent"
                          >
                            {f.label}
                          </button>
                        ))
                      ) : (
                        <span className="rounded-full bg-well px-3 py-1 text-[12.5px] text-fg2">
                          {t.L('Auto alerts active', 'ការព្រមានស្វ័យប្រវត្តិសកម្ម')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom 3 Quick-Action Cards (matching reference card bottom strip) */}
              <div className="mt-6 grid gap-3 border-t border-hair pt-5 sm:grid-cols-3">
                <Link
                  href="/billing"
                  className="v2-press group flex items-center justify-between gap-3 rounded-2xl border border-hair bg-well/75 p-4 transition-colors hover:border-accent hover:bg-surface"
                >
                  <div className="min-w-0">
                    <p className="text-[14.5px] font-semibold text-fg group-hover:text-accent">
                      {t.L('Bakong KHQR Plan', 'គម្រោង Bakong KHQR')}
                    </p>
                    <p className="mt-0.5 text-[12.5px] leading-snug text-fg2">
                      {t.L('Upgrade daily AI chat limit & crop diagnosis.', 'ដំឡើងកូតាជជែក AI និងវិភាគដំណាំប្រចាំថ្ងៃ។')}
                    </p>
                  </div>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full border border-hair bg-surface text-fg2 transition-colors group-hover:border-accent group-hover:text-accent">
                    <IconChevronRight size={15} />
                  </span>
                </Link>

                <Link
                  href="/analytics"
                  className="v2-press group flex items-center justify-between gap-3 rounded-2xl border border-hair bg-well/75 p-4 transition-colors hover:border-accent hover:bg-surface"
                >
                  <div className="min-w-0">
                    <p className="text-[14.5px] font-semibold text-fg group-hover:text-accent">
                      {t.L('Weather Analytics', 'វិភាគទិន្នន័យអាកាសធាតុ')}
                    </p>
                    <p className="mt-0.5 text-[12.5px] leading-snug text-fg2">
                      {t.L('Interactive charts, rankings & climate trends.', 'ក្រាហ្វនិន្នាការ ចំណាត់ថ្នាក់ខេត្ត និងប្រវត្តិអាកាសធាតុ។')}
                    </p>
                  </div>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full border border-hair bg-surface text-fg2 transition-colors group-hover:border-accent group-hover:text-accent">
                    <IconChevronRight size={15} />
                  </span>
                </Link>

                <Link
                  href="/crop-prediction"
                  className="v2-press group flex items-center justify-between gap-3 rounded-2xl border border-hair bg-well/75 p-4 transition-colors hover:border-accent hover:bg-surface"
                >
                  <div className="min-w-0">
                    <p className="text-[14.5px] font-semibold text-fg group-hover:text-accent">
                      {t.L('Crop Yield & Windows', 'ទិន្នផល និងម៉ោងបាញ់ថ្នាំ')}
                    </p>
                    <p className="mt-0.5 text-[12.5px] leading-snug text-fg2">
                      {t.L('Live ET₀, spray windows & sun-drying guide.', 'ទិន្នន័យ ET₀ ម៉ោងបាញ់ថ្នាំ និងថ្ងៃហាលកសិផល។')}
                    </p>
                  </div>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full border border-hair bg-surface text-fg2 transition-colors group-hover:border-accent group-hover:text-accent">
                    <IconChevronRight size={15} />
                  </span>
                </Link>
              </div>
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
                disabled={busy || !place.fresh || Boolean(favorites.data?.some((f) => f.locationCode === communeCode))}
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
                {favorites.data?.some((f) => f.locationCode === communeCode)
                  ? t.L(
                      `${place.fresh && place.data ? place.data.data.en : communeCode} already saved ✓`,
                      `បានរក្សាទុក ${place.fresh && place.data ? place.data.data.kh : communeCode} រួចហើយ ✓`,
                    )
                  : t.L(
                      `Save ${place.fresh && place.data ? place.data.data.en : communeCode}`,
                      `រក្សាទុក ${place.fresh && place.data ? place.data.data.kh : communeCode}`,
                    )}
              </button>
              <div className="space-y-2">
                {favorites.fresh && favorites.data?.length ? (
                  favorites.data.map((f) => {
                    const isCurrent = f.locationCode === communeCode;
                    return (
                      <div key={f.id} className="flex items-center justify-between gap-2 rounded-xl bg-well px-3.5 py-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setCommuneCode(f.locationCode);
                            router.push('/');
                          }}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left text-[15px] font-medium text-fg transition-colors hover:text-accent"
                          title={t.L('Open weather for this commune', 'មើលអាកាសធាតុសម្រាប់ឃុំនេះ')}
                        >
                          <span className="truncate">{f.label}</span>
                          {isCurrent && (
                            <span className="shrink-0 rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-accent">
                              {t.L('Active', 'កំពុងប្រើ')}
                            </span>
                          )}
                          <span className="shrink-0 text-[12px] text-fg2">↗</span>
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
                          className="shrink-0 cursor-pointer text-[13px] font-semibold text-fg2 hover:text-[var(--lvc-red)]"
                        >
                          {t.L('Remove', 'ដកចេញ')}
                        </button>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-[14px] text-fg2">
                    {t.L('No saved communes yet.', 'មិនទាន់មានឃុំដែលបានរក្សាទុកទេ។')}
                  </p>
                )}
              </div>
            </section>

            {/* Automatic Alert Subscriptions — 1-Click Connect Email & Telegram */}
            <section className="glass-card space-y-4 rounded-[26px] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <IconBell size={19} className="text-accent" />
                  <h2 className="text-[18px] font-semibold text-fg">
                    {t.L('Automatic weather alerts', 'ការព្រមានអាកាសធាតុស្វ័យប្រវត្តិ')}
                  </h2>
                </div>
                <span className="rounded-full bg-well px-2.5 py-1 text-[12px] font-medium text-fg2">
                  {place.fresh && place.data ? t.pick(place.data.data) : communeCode}
                </span>
              </div>
              <p className="text-[13.5px] leading-relaxed text-fg2">
                {t.L(
                  'Connect Email or Telegram in one click to receive automatic heatwave, storm, flood, UV, and air-quality warnings.',
                  'ភ្ជាប់ Email ឬ Telegram ដោយចុចតែម្ដង ដើម្បីទទួលការព្រមានរលកកម្ដៅ ព្យុះ ទឹកជំនន់ UV និងខ្យល់ពុលដោយស្វ័យប្រវត្តិ។',
                )}
              </p>

              {noticeMsg && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-[13px] font-medium text-emerald-700 dark:text-emerald-300">
                  <span>{noticeMsg}</span>
                  <button type="button" onClick={() => setNoticeMsg(null)} className="text-xs opacity-70 hover:opacity-100">✕</button>
                </div>
              )}

              {(() => {
                const mySubs = (subs.fresh ? subs.data : [])?.filter((s) => s.userId === session.userId) ?? [];
                const emailSub = mySubs.find((s) => s.channel === 'EMAIL' && s.locationCode === communeCode);
                const tgSub = mySubs.find((s) => s.channel === 'TELEGRAM' && s.locationCode === communeCode);
                const otherSubs = mySubs.filter((s) => s.locationCode !== communeCode);

                return (
                  <div className="space-y-3">
                    {/* 1. Telegram Connect Row */}
                    <div className="rounded-2xl border border-hair bg-well/65 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#2AABEE]/15 text-[#2AABEE]">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                              <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
                            </svg>
                          </span>
                          <div className="min-w-0">
                            <p className="text-[15px] font-semibold text-fg">Telegram</p>
                            <p className="truncate text-[12.5px] text-fg2">
                              {tgSub
                                ? `${t.L('Connected', 'បានភ្ជាប់')} · ${tgSub.target}`
                                : me?.telegramChatId
                                  ? `${t.L('Ready to enable', 'រួចរាល់សម្រាប់បើក')} · ${me.telegramChatId}`
                                  : t.L('Instant bot alerts via @CambodiaWeatherAlertBot', 'ទទួលការព្រមានភ្លាមៗតាម @CambodiaWeatherAlertBot')}
                            </p>
                          </div>
                        </div>

                        {tgSub ? (
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[12px] font-semibold text-emerald-700 dark:text-emerald-300">
                              ✓ {t.L('Active', 'កំពុងដំណើរការ')}
                            </span>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                run(async () => {
                                  await request('/notifications/subscriptions/' + tgSub.id, undefined, true);
                                  subs.retry();
                                })
                              }
                              className="cursor-pointer rounded-xl px-2.5 py-1.5 text-[13px] font-semibold text-fg2 hover:bg-well hover:text-[var(--lvc-red)]"
                            >
                              {t.L('Disconnect', 'ផ្តាច់')}
                            </button>
                          </div>
                        ) : me?.telegramChatId ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => subscribeChannel('TELEGRAM', me.telegramChatId!)}
                            className="v2-press cursor-pointer rounded-xl bg-[#2AABEE] px-4 py-2 text-[13.5px] font-semibold text-white hover:brightness-105 disabled:opacity-50"
                          >
                            {t.L('Connect Telegram', 'ភ្ជាប់ Telegram')}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setShowTelegramConnect((v) => !v)}
                            className="v2-press cursor-pointer rounded-xl bg-[#2AABEE] px-4 py-2 text-[13.5px] font-semibold text-white hover:brightness-105 disabled:opacity-50"
                          >
                            {showTelegramConnect ? t.L('Close', 'បិទ') : t.L('Connect Telegram', 'ភ្ជាប់ Telegram')}
                          </button>
                        )}
                      </div>

                      {!tgSub && !me?.telegramChatId && showTelegramConnect && (
                        <div className="mt-3 border-t border-hair pt-3">
                          <TelegramLoginButton
                            locationCode={communeCode}
                            preferredLang={language}
                            disabled={busy}
                            onSuccess={(account) => {
                              setShowTelegramConnect(false);
                              handleTelegramSuccess(account);
                              subs.retry();
                              profileMe.retry();
                            }}
                            onError={(msg) => setErrorMsg(msg)}
                          />
                        </div>
                      )}
                    </div>

                    {/* 2. Email Connect Row */}
                    <div className="rounded-2xl border border-hair bg-well/65 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <rect x="3" y="5" width="18" height="14" rx="2.5" />
                              <path d="m3 7 9 6 9-6" />
                            </svg>
                          </span>
                          <div className="min-w-0">
                            <p className="text-[15px] font-semibold text-fg">Email</p>
                            <p className="truncate text-[12.5px] text-fg2">
                              {emailSub
                                ? `${t.L('Connected', 'បានភ្ជាប់')} · ${emailSub.target}`
                                : me?.email
                                  ? `${t.L('Ready to enable', 'រួចរាល់សម្រាប់បើក')} · ${me.email}`
                                  : t.L('Receive daily summaries & weather alerts by email', 'ទទួលសេចក្ដីសង្ខេប និងការព្រមានអាកាសធាតុតាម Email')}
                            </p>
                          </div>
                        </div>

                        {emailSub ? (
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[12px] font-semibold text-emerald-700 dark:text-emerald-300">
                              ✓ {t.L('Active', 'កំពុងដំណើរការ')}
                            </span>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                run(async () => {
                                  await request('/notifications/subscriptions/' + emailSub.id, undefined, true);
                                  subs.retry();
                                })
                              }
                              className="cursor-pointer rounded-xl px-2.5 py-1.5 text-[13px] font-semibold text-fg2 hover:bg-well hover:text-[var(--lvc-red)]"
                            >
                              {t.L('Disconnect', 'ផ្តាច់')}
                            </button>
                          </div>
                        ) : me?.email ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => subscribeChannel('EMAIL', me.email!)}
                            className="v2-press cursor-pointer rounded-xl bg-accent px-4 py-2 text-[13.5px] font-semibold text-on-accent hover:opacity-95 disabled:opacity-50"
                          >
                            {t.L('Connect Email', 'ភ្ជាប់ Email')}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setShowEmailConnect((v) => !v)}
                            className="v2-press cursor-pointer rounded-xl bg-accent px-4 py-2 text-[13.5px] font-semibold text-on-accent hover:opacity-95 disabled:opacity-50"
                          >
                            {showEmailConnect ? t.L('Close', 'បិទ') : t.L('Connect Email', 'ភ្ជាប់ Email')}
                          </button>
                        )}
                      </div>

                      {!emailSub && !me?.email && showEmailConnect && (
                        <div className="mt-3 space-y-2.5 border-t border-hair pt-3">
                          <GoogleLoginButton onCredential={handleGoogleLink} disabled={busy} text="continue_with" />
                          <form onSubmit={handleEmailConnectSubmit} className="flex flex-col gap-2 sm:flex-row">
                            <input
                              type="email"
                              required
                              value={connectEmailInput}
                              onChange={(e) => setConnectEmailInput(e.target.value)}
                              placeholder={t.L('Enter your email (e.g. name@gmail.com)', 'បញ្ចូល Email របស់អ្នក (ឧ. name@gmail.com)')}
                              className="min-h-10 flex-1 rounded-xl border border-hair bg-surface px-3.5 text-[14px] text-fg placeholder:text-fg2"
                            />
                            <button
                              type="submit"
                              disabled={busy}
                              className="v2-press min-h-10 shrink-0 rounded-xl bg-accent px-4 text-[13.5px] font-semibold text-on-accent disabled:opacity-50"
                            >
                              {t.L('Connect', 'ភ្ជាប់')}
                            </button>
                          </form>
                        </div>
                      )}
                    </div>

                    {/* Other commune subscriptions, if any */}
                    {otherSubs.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <p className="text-[12px] font-medium text-fg2">
                          {t.L('Other subscribed communes', 'ឃុំផ្សេងទៀតដែលបានភ្ជាប់')}
                        </p>
                        {otherSubs.map((s) => (
                          <div key={s.id} className="flex items-center justify-between gap-2 rounded-2xl bg-well px-3.5 py-2 text-[13.5px]">
                            <div className="min-w-0">
                              <span className="inline-block rounded-full bg-accent/15 px-2.5 py-0.5 text-[11px] font-medium text-accent">
                                {s.channel}
                              </span>
                              <span className="ml-2 truncate font-medium text-fg">{s.target}</span>
                              <span className="ml-1.5 text-[12px] text-fg2">({s.locationCode})</span>
                            </div>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                run(async () => {
                                  await request('/notifications/subscriptions/' + s.id, undefined, true);
                                  subs.retry();
                                })
                              }
                              className="shrink-0 cursor-pointer text-[12.5px] font-semibold text-fg2 hover:text-[var(--lvc-red)]"
                            >
                              {t.L('Disconnect', 'ផ្តាច់')}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </section>
          </div>
        </div>
      </div>
    );
  }

  const highlights = [
    {
      icon: IconPin,
      label: t.L('Save your favorite communes across 25 provinces', 'រក្សាទុកឃុំសង្កាត់ដែលអ្នកចង់តាមដានទាំង ២៥ ខេត្ត'),
    },
    {
      icon: IconBell,
      label: t.L('Get instant rain & flood alerts via Telegram and Email', 'ទទួលការជូនដំណឹងភ្លៀង និងទឹកជំនន់ភ្លាមៗតាម Telegram និង Email'),
    },
    {
      icon: IconSparkles,
      label: t.L('Ask the Khmer Agri-AI backed by 1,700+ local reports', 'សួរជំនួយការ AI កសិកម្មខ្មែរ ដែលផ្អែកលើឯកសារជាង ១,៧០០'),
    },
  ];

  // Unauthenticated Split-Card Login / Register View
  return (
    <div className="flex min-h-[calc(100svh-40px)] items-center justify-center px-2 py-4 sm:px-4">
      <div className="relative grid w-full max-w-[1220px] overflow-hidden rounded-3xl border border-hair bg-surface shadow-[0_20px_54px_-22px_rgb(8_28_38/0.32)] lg:grid-cols-[0.98fr_1.12fr]">
        {/* Left Branded Value Panel with Layered Teal Paper-Cut Waves */}
        <div className="relative flex flex-col justify-between gap-4 overflow-hidden bg-[#062E32] px-6 pt-6 pb-16 text-white sm:px-8 sm:pt-7 sm:pb-18 lg:gap-8 lg:py-10 lg:pl-10 lg:pr-28">
          <TealPaperWaveBackdrop />

          {/* Top Brand Lockup */}
          <div className="relative z-10 flex items-center gap-3">
            <svg width="36" height="36" viewBox="0 0 30 30" aria-hidden="true" className="shrink-0 rounded-full ring-2 ring-white/25">
              <path d="M0 0h30v30H0z" fill="#0f5f73" />
              <circle cx="20.5" cy="9.5" r="3.8" fill="#ffd98a" />
              <path d="M0 19.5Q8 17.500 15 19T30 18.500V30H0z" fill="#a9dbe2" />
              <path d="M9.700 20.500l.5-10h1l.6 10zM10.700 3l1.200 3.200 3.300-.9-1.900 2.900 2.900 1.800-3.400.4.5 3.400-2.600-2.200-2.600 2.200.5-3.400-3.400-.4 2.900-1.800L6.200 5.300l3.300.9z" fill="#06222b" />
            </svg>
            <div>
              <p className="text-[15.5px] font-semibold leading-snug">{t.L('Cambodia weather', 'អាកាសធាតុកម្ពុជា')}</p>
              <p className="text-[12px] font-medium leading-relaxed text-cyan-100/80">
                {t.L('Open Data × AI Platform', 'វេទិកាទិន្នន័យបើកចំហ × AI')}
              </p>
            </div>
          </div>

          {/* Center Value Proposition & Feature Cards */}
          <div className="relative z-10 space-y-5">
            <div className="space-y-1.5 lg:space-y-2">
              <h2 className="text-[20px] font-semibold leading-[1.35] sm:text-[23px] lg:text-[28px]">
                {t.L('Track province weather and crop alerts', 'តាមដានអាកាសធាតុ និងដំណាំគ្រប់ខេត្ត')}
              </h2>
              <p className="text-[13.5px] leading-relaxed text-white/85 lg:text-[14px]">
                {t.L(
                  'Live commune forecasts, soil moisture, and Khmer farming guidance in one place.',
                  'ព្យាករណ៍អាកាសធាតុតាមឃុំសង្កាត់ សំណើមដី និងការណែនាំកសិកម្មខ្មែរនៅកន្លែងតែមួយ។',
                )}
              </p>
            </div>

            <ul className="hidden space-y-2.5 lg:block">
              {highlights.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="flex items-start gap-3 rounded-2xl border border-white/15 bg-[#062C30]/55 px-4 py-3 text-[13.5px] font-medium leading-relaxed text-white/95 backdrop-blur-md"
                >
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-white/15 text-cyan-100">
                    <Icon size={15} />
                  </span>
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="relative z-10 hidden text-[12px] leading-relaxed text-cyan-100/75 lg:block">
            {t.L('Live weather · Soil & crop guide · AI advisor', 'អាកាសធាតុផ្ទាល់ · ណែនាំដំណាំ · ជំនួយការ AI')}
          </p>
        </div>

        {/* Right Crisp Form Panel */}
        <div className="relative -mt-px flex flex-col justify-between gap-6 bg-surface p-6 sm:p-10 lg:mt-0 lg:-ml-px lg:px-14 lg:py-10">
          {/* Top utility bar: Back + Language toggle */}
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/"
              className="v2-press inline-flex min-h-10 items-center gap-1.5 rounded-full bg-well px-4 py-2 text-[13.5px] font-medium leading-relaxed text-fg transition-colors hover:bg-fg/10"
            >
              <span aria-hidden="true">←</span>
              <span>{t.L('Home', 'ទំព័រដើម')}</span>
            </Link>
            <button
              type="button"
              onClick={() => setLang(lang === 'kh' ? 'en' : 'kh')}
              className="v2-press inline-flex min-h-10 items-center justify-center rounded-full bg-well px-4 py-2 text-[13.5px] font-medium leading-relaxed text-fg transition-colors hover:bg-fg/10"
            >
              {lang === 'kh' ? 'EN' : 'ខ្មែរ'}
            </button>
          </div>

          <div className="mx-auto w-full max-w-[420px]">
            {/* Mode Switcher Tabs */}
            <SlidingPillTabs
              label={t.L('Account mode', 'ជ្រើសរើសប្រភេទគណនី')}
              value={register ? 'register' : 'login'}
              onChange={(mode) => {
                setRegister(mode === 'register');
                setErrorMsg(null);
                setShowForgotHint(false);
              }}
              options={[
                { value: 'login', label: t.L('Sign in', 'ចូលគណនី') },
                { value: 'register', label: t.L('Create account', 'បង្កើតគណនី') },
              ]}
              className="mb-6 w-full"
            />

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={register ? 'register' : 'login'}
                initial={reduce ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: DURATION_REVEAL, ease: MOTION_EASE }}
              >
                <h1 className="text-[24px] font-semibold leading-[1.35] text-fg sm:text-[26px]">
                  {register ? t.L('Create your account', 'បង្កើតគណនីថ្មី') : t.L('Sign in', 'ចូលគណនី')}
                </h1>
                <p className="mt-1 text-[14px] leading-relaxed text-fg2">
                  {register
                    ? t.L('Enter your details below to get started', 'បំពេញព័ត៌មានខាងក្រោមដើម្បីចាប់ផ្ដើម')
                    : t.L('Sign in with your email or phone to continue', 'ចូលគណនីដោយប្រើអ៊ីមែល ឬលេខទូរស័ព្ទ')}
                </p>

                {errorMsg && (
                  <p
                    role="alert"
                    className="mt-4 rounded-2xl bg-[var(--lvb-red)] px-4 py-3 text-[13.5px] font-medium leading-relaxed text-[var(--lvc-red)]"
                  >
                    {errorMsg}
                  </p>
                )}

                <form onSubmit={handleAuth} className="mt-5 space-y-4">
                  {register && (
                    <div className="space-y-1.5">
                      <label htmlFor="auth-name" className="block text-[13px] font-medium leading-relaxed text-fg">
                        {t.L('Full name', 'ឈ្មោះពេញ')}
                      </label>
                      <div className="flex min-h-12 items-center gap-3 rounded-xl border border-hair bg-surface px-3.5 transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
                        <IconUser size={18} className="shrink-0 text-fg2" />
                        <input
                          id="auth-name"
                          name="name"
                          autoComplete="name"
                          placeholder={t.L('e.g. Sok Dara', 'ឧ. សុខ តារា')}
                          required
                          className="w-full bg-transparent text-[15px] leading-relaxed text-fg placeholder:text-fg2/70 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="auth-id" className="block text-[13px] font-medium leading-relaxed text-fg">
                      {t.L('Email or phone', 'អ៊ីមែល ឬលេខទូរស័ព្ទ')}
                    </label>
                    <div className="flex min-h-12 items-center gap-3 rounded-xl border border-hair bg-surface px-3.5 transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
                      <IconUser size={18} className="shrink-0 text-fg2" />
                      <input
                        id="auth-id"
                        name="identifier"
                        autoComplete="username"
                        placeholder={t.L('name@example.com or 012 345 678', 'name@example.com ឬ 012 345 678')}
                        required
                        className="w-full bg-transparent text-[15px] leading-relaxed text-fg placeholder:text-fg2/70 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="auth-pass" className="block text-[13px] font-medium leading-relaxed text-fg">
                        {t.L('Password', 'ពាក្យសម្ងាត់')}
                      </label>
                      {!register && (
                        <button
                          type="button"
                          onClick={() => setShowForgotHint((v) => !v)}
                          className="text-[12.5px] font-medium leading-relaxed text-accent transition-opacity hover:opacity-80"
                        >
                          {t.L('Forgot password?', 'ភ្លេចពាក្យសម្ងាត់?')}
                        </button>
                      )}
                    </div>
                    <div className="flex min-h-12 items-center gap-3 rounded-xl border border-hair bg-surface px-3.5 transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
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
                        className="w-full bg-transparent text-[15px] leading-relaxed text-fg placeholder:text-fg2/70 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? t.L('Hide password', 'លាក់ពាក្យសម្ងាត់') : t.L('Show password', 'បង្ហាញពាក្យសម្ងាត់')}
                        className="shrink-0 rounded-full px-2.5 py-1 text-[12.5px] font-medium leading-relaxed text-accent transition-colors hover:bg-well"
                      >
                        {showPassword ? t.L('Hide', 'លាក់') : t.L('Show', 'បង្ហាញ')}
                      </button>
                    </div>
                    {register && (
                      <p className="text-[12px] leading-relaxed text-fg2">
                        {t.L('Use at least 6 characters to keep your account safe.', 'ប្រើពាក្យសម្ងាត់យ៉ាងតិច ៦ តួអក្សរ ដើម្បីការពារគណនីរបស់អ្នក។')}
                      </p>
                    )}
                    {!register && showForgotHint && (
                      <p className="rounded-2xl border border-hair bg-well/70 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-fg2">
                        {t.L(
                          'Need help getting back in? Sign in instantly with Telegram or Google below if linked, or message @CambodiaWeatherAlertBot for support.',
                          'ភ្លេចពាក្យសម្ងាត់មែនទេ? អ្នកអាចចូលគណនីភ្លាមៗតាម Telegram ឬ Google ខាងក្រោម ឬទាក់ទង @CambodiaWeatherAlertBot ដើម្បីសុំជំនួយ។',
                        )}
                      </p>
                    )}
                  </div>

                  {register && (
                    <>
                      <div className="space-y-1.5">
                        <label htmlFor="auth-tg" className="block text-[13px] font-medium leading-relaxed text-fg">
                          {t.L('Telegram Chat ID', 'Telegram Chat ID')}{' '}
                          <span className="font-normal text-fg2">({t.L('optional', 'មិនបាច់ក៏បាន')})</span>
                        </label>
                        <div className="flex min-h-12 items-center gap-3 rounded-xl border border-hair bg-surface px-3.5 transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
                          <IconBell size={18} className="shrink-0 text-fg2" />
                          <input
                            id="auth-tg"
                            name="telegramChatId"
                            placeholder={t.L('e.g. 123456789 (get from @userinfobot)', 'ឧ. 123456789 (យកពី @userinfobot)')}
                            className="w-full bg-transparent text-[15px] leading-relaxed text-fg placeholder:text-fg2/70 focus:outline-none"
                          />
                        </div>
                      </div>
                      <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-hair bg-well/60 px-4 py-3 text-[13px] text-fg">
                        <input
                          type="checkbox"
                          checked={autoSubscribe}
                          onChange={(e) => setAutoSubscribe(e.target.checked)}
                          className="mt-0.5 size-4 accent-[var(--c-accent)]"
                        />
                        <span className="leading-relaxed">
                          {t.L(
                            'Automatically enable Email & Telegram weather alerts for my selected commune',
                            'បើកការព្រមានអាកាសធាតុតាម Email និង Telegram ដោយស្វ័យប្រវត្តិសម្រាប់ឃុំរបស់ខ្ញុំ',
                          )}
                        </span>
                      </label>
                    </>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="v2-press mt-2 min-h-12 w-full rounded-full bg-accent px-5 py-2.5 text-[15px] font-medium leading-relaxed text-on-accent transition-opacity hover:opacity-95 disabled:opacity-50"
                  >
                    {busy
                      ? t.L('Please wait…', 'សូមរង់ចាំ…')
                      : register
                        ? t.L('Create account', 'បង្កើតគណនី')
                        : t.L('Sign in', 'ចូលគណនី')}
                  </button>
                </form>

                {/* Social Login: Telegram + Google */}
                <div className="mt-5">
                  <div className="relative flex items-center py-2">
                    <div className="flex-grow border-t border-hair" />
                    <span className="mx-3 shrink-0 text-[12px] font-medium leading-relaxed text-fg2">
                      {t.L('or continue with', 'ឬបន្តជាមួយ')}
                    </span>
                    <div className="flex-grow border-t border-hair" />
                  </div>
                  <div className="mx-auto mt-2.5 flex w-full max-w-[380px] flex-col gap-2.5">
                    <TelegramLoginButton
                      locationCode={communeCode}
                      preferredLang={language}
                      disabled={busy}
                      onSuccess={handleTelegramSuccess}
                      onError={(msg) => setErrorMsg(msg)}
                    />
                    <GoogleLoginButton onCredential={handleGoogleLogin} disabled={busy} text="continue_with" />
                    <p className="mt-1 rounded-2xl border border-hair/70 bg-well/60 px-3.5 py-2.5 text-center text-[12px] leading-relaxed text-fg2">
                      {t.L(
                        'Telegram opens @CambodiaWeatherAlertBot — tap Start once for instant sign-in and weather alerts.',
                        'បើក @CambodiaWeatherAlertBot រួចចុច Start ម្ដង ដើម្បីចូលគណនី និងទទួលការព្រមានអាកាសធាតុភ្លាមៗ។',
                      )}
                    </p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <p className="text-center text-[13px] leading-relaxed text-fg2">
            {register ? t.L('Already have an account?', 'មានគណនីរួចហើយ?') : t.L("Don't have an account?", 'មិនទាន់មានគណនី?')}{' '}
            <button
              type="button"
              onClick={() => {
                setRegister((v) => !v);
                setErrorMsg(null);
                setShowForgotHint(false);
              }}
              className="font-medium text-accent underline underline-offset-4 transition-opacity hover:opacity-80"
            >
              {register ? t.L('Sign in', 'ចូលគណនី') : t.L('Create account', 'បង្កើតគណនី')}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
