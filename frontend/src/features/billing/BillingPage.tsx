'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { IconCheck, IconClose, IconSparkles } from '@/components/ui/Icons';
import { LoadingLines, MissingNote } from '@/components/ui/SolidCard';
import { env } from '@/config/env';
import { useResource } from '@/hooks/useResource';
import { getJson } from '@/lib/api/client';
import { useAppState } from '@/providers/AppStateProvider';
import { useLanguage } from '@/providers/LanguageProvider';

export interface SubscriptionPlan {
  code: string;
  nameEn: string;
  nameKh: string;
  priceUsd: number;
  durationDays: number;
  maxFavoriteLocations: number;
  aiDailyLimit: number;
  apiAccess: boolean;
  active: boolean;
}

interface UserSubscription {
  id: number;
  planCode: string;
  status: string;
  startsAt?: string;
  expiresAt?: string;
}

interface SubscriptionStatus {
  effectivePlan: SubscriptionPlan;
  activeSubscription: UserSubscription | null;
}

interface CheckoutResponse {
  transactionId: number;
  planCode: string;
  amount: number;
  currency: string;
  khqrString: string;
  md5: string;
  status: string;
  bakongMode: string;
  pollIntervalMs: number;
  /** Until when the server keeps checking this payment. */
  expiresAt: string;
  /** Until when a banking app accepts the QR code. */
  qrExpiresAt?: string;
  createdAt?: string;
  notice?: string | null;
  buyerPaidAt?: string | null;
}

const qrSecondsLeft = (c: CheckoutResponse) =>
  Math.max(0, Math.ceil((Date.parse(c.qrExpiresAt ?? c.expiresAt) - Date.now()) / 1000)) || 0;

interface PaymentStatus {
  md5: string;
  planCode: string;
  status: string;
  subscriptionActivated: boolean;
  paidAt: string | null;
  expiresAt: string | null;
  message: string;
  /** BANK_LIMIT: Bakong cannot be asked anymore today. */
  notice?: string | null;
  /** The buyer says they have paid and Bakong gives no answer, so a person looks for the money. */
  buyerPaidAt?: string | null;
}

export function BillingPage() {
  const { t, lang, setLang } = useLanguage();
  const { session } = useAppState();

  const plansRes = useResource('billing:plans', () => getJson<SubscriptionPlan[]>('/billing/plans'));
  const [subStatus, setSubStatus] = useState<SubscriptionStatus | null>(null);
  const [checkout, setCheckout] = useState<CheckoutResponse | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [checkingOutCode, setCheckingOutCode] = useState<string | null>(null);
  const [paymentResult, setPaymentResult] = useState<PaymentStatus | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [pending, setPending] = useState<CheckoutResponse[]>([]);
  const [cancelling, setCancelling] = useState<string | null>(null);

  const loadSubscription = useCallback(async () => {
    if (!session?.token) {
      setSubStatus(null);
      return;
    }
    try {
      const res = await fetch(`${env.apiUrl}/billing/subscription`, {
        headers: { Authorization: `Bearer ${session.token}`, Accept: 'application/json' },
        cache: 'no-store',
      });
      if (res.ok) {
        const data = (await res.json()) as SubscriptionStatus;
        setSubStatus(data);
      }
    } catch {
      /* ignore */
    }
  }, [session?.token]);

  useEffect(() => {
    void loadSubscription();
  }, [loadSubscription]);

  // Payments started earlier. Loaded again whenever the payment window closes.
  const windowOpen = checkout !== null;
  useEffect(() => {
    if (!session?.token || windowOpen) return;
    const controller = new AbortController();
    fetch(`${env.apiUrl}/billing/pending`, {
      headers: { Authorization: `Bearer ${session.token}`, Accept: 'application/json' },
      signal: controller.signal,
      cache: 'no-store',
    })
      .then((res) => (res.ok ? (res.json() as Promise<CheckoutResponse[]>) : []))
      .then((rows) => {
        if (!controller.signal.aborted) setPending(rows);
      })
      .catch(() => {
        /* The server checks these payments by itself, so the list is only a shortcut. */
      });
    return () => controller.abort();
  }, [session?.token, windowOpen]);

  function reopen(payment: CheckoutResponse) {
    setErrorMsg(null);
    setPaymentResult(null);
    setSecondsLeft(qrSecondsLeft(payment));
    setQrDataUrl(null);
    setCheckout(payment);
  }

  /** The server asks Bakong first: a payment that was already made starts the plan instead of being cancelled. */
  async function cancelPayment(payment: CheckoutResponse) {
    if (!session?.token || cancelling) return;
    setErrorMsg(null);
    setCancelling(payment.md5);
    try {
      const res = await fetch(`${env.apiUrl}/billing/cancel/${encodeURIComponent(payment.md5)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.token}`, Accept: 'application/json' },
      });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as PaymentStatus;
      if (data.status === 'FAILED') {
        setErrorMsg(t.L(
          'Bakong found a payment, but its details do not match. It was not cancelled. Please contact us.',
          'Bakong រកឃើញការទូទាត់មួយ ប៉ុន្តែព័ត៌មានមិនត្រូវគ្នា។ វាមិនត្រូវបានបោះបង់ទេ។ សូមទាក់ទងមកយើង។',
        ));
        return;
      }
      setPending((rows) => rows.filter((p) => p.md5 !== payment.md5));
      setCheckout(null);
      if (data.subscriptionActivated) {
        reopen(payment);
        setPaymentResult(data);
        void loadSubscription();
      }
    } catch {
      setErrorMsg(t.L('Could not cancel the payment. Try again shortly.', 'មិនអាចបោះបង់ការទូទាត់បានទេ។ សូមសាកម្ដងទៀតបន្តិចក្រោយ។'));
    } finally {
      setCancelling(null);
    }
  }

  useEffect(() => {
    if (!checkout?.khqrString) {
      setQrDataUrl(null);
      return;
    }
    let active = true;
    QRCode.toDataURL(checkout.khqrString, {
      width: 300,
      margin: 4,
      errorCorrectionLevel: 'M',
      color: { dark: '#0b1f2a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [checkout?.khqrString]);

  useEffect(() => {
    if (!checkout || paymentResult?.subscriptionActivated) return;
    const update = () => setSecondsLeft(qrSecondsLeft(checkout));
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [checkout, paymentResult?.subscriptionActivated]);

  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !checkout) return;
    dialog.showModal();
    return () => dialog.close();
  }, [checkout]);

  const activeCheck = useRef<AbortController | null>(null);
  const retryAt = useRef(0);
  const bankLimit = (paymentResult ? paymentResult.notice : checkout?.notice) === 'BANK_LIMIT';
  const settled = !!paymentResult && (paymentResult.subscriptionActivated ||
    ['PAID','EXPIRED','CANCELLED','FAILED'].includes(paymentResult.status));
  // Nobody should pay twice, so the QR code is hidden while a person looks for the money.
  const personLooks = !settled && !!(paymentResult ? paymentResult.buyerPaidAt : checkout?.buyerPaidAt);

  useEffect(() => {
    retryAt.current = 0;
    setCheckingStatus(false);
    return () => {
      activeCheck.current?.abort();
      activeCheck.current = null;
    };
  }, [checkout?.md5, session?.token]);

  const verifyNow = useCallback(
    async (md5: string, manual = false) => {
      if (!session?.token || activeCheck.current || settled || Date.now() < retryAt.current) return;
      const controller = new AbortController();
      activeCheck.current = controller;
      setCheckingStatus(true);
      try {
        const res = await fetch(`${env.apiUrl}/billing/verify/${encodeURIComponent(md5)}${manual ? '?ask=true' : ''}`, {
          headers: { Authorization: `Bearer ${session.token}`, Accept: 'application/json' },
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(env.requestTimeoutMs)]),
          cache: 'no-store',
        });
        if (controller.signal.aborted) return;
        if (res.status === 429) {
          const delay = res.headers.get('retry-after');
          const until = delay && Date.parse(delay);
          retryAt.current = delay && /^\d+$/.test(delay) ? Date.now() + Number(delay)*1000
            : until && Number.isFinite(until) ? until : Date.now()+30000;
        }
        if (!res.ok) throw new Error();
        const data = (await res.json()) as PaymentStatus;
        if (controller.signal.aborted || data.md5 !== md5) return;
        setErrorMsg(null);
        setPaymentResult(data);
        if (data.subscriptionActivated) void loadSubscription();
      } catch {
        if (manual && !controller.signal.aborted) {
          setErrorMsg(t.L('Could not check payment. Try again shortly.', 'មិនអាចផ្ទៀងផ្ទាត់ការទូទាត់បានទេ។ សូមសាកម្ដងទៀត។'));
        }
      } finally {
        if (activeCheck.current === controller) {
          activeCheck.current = null;
          setCheckingStatus(false);
        }
      }
    },
    [session?.token, loadSubscription, settled, t],
  );

  useEffect(() => {
    if (!checkout?.md5 || settled || !session?.token) return;
    const expiry = Date.parse(checkout.expiresAt);
    if (!Number.isFinite(expiry) || expiry <= Date.now()) return;
    const interval = Math.max(3000, checkout.pollIntervalMs || 5000);
    const id = setInterval(() => {
      if (Date.now() >= expiry) {
        clearInterval(id);
        return;
      }
      if (document.visibilityState === 'visible') void verifyNow(checkout.md5);
    }, interval);
    return () => clearInterval(id);
  }, [checkout, settled, session?.token, verifyNow]);

  async function startCheckout(planCode: string) {
    if (!session?.token) return;
    setErrorMsg(null);
    setPaymentResult(null);
    setCheckingOutCode(planCode);
    try {
      const res = await fetch(`${env.apiUrl}/billing/checkout`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ planCode }),
      });
      if (!res.ok) {
        let msg = t.L('Could not generate Bakong KHQR.', 'មិនអាចបង្កើត Bakong KHQR បានទេ។');
        try {
          const body = (await res.json()) as { detail?: string; message?: string };
          if (body.detail) msg = body.detail;
          else if (body.message) msg = body.message;
        } catch {
          /* ignore */
        }
        throw new Error(msg);
      }
      const data = (await res.json()) as CheckoutResponse;
      setSecondsLeft(qrSecondsLeft(data));
      setQrDataUrl(null);
      setCheckout(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.L('Checkout failed.', 'ការទូទាត់មានបញ្ហា។'));
    } finally {
      setCheckingOutCode(null);
    }
  }

  // API access does not exist yet, so a plan that sells it is not offered.
  const plans = (plansRes.data ?? []).filter((p) => p.active);
  const currentCode = subStatus?.effectivePlan?.code ?? 'FREE';
  const currentPrice = subStatus?.effectivePlan?.priceUsd ?? 0;

  const startedAt = new Intl.DateTimeFormat(lang === 'kh' ? 'km-KH' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Phnom_Penh',
  });

  const formatTimer = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const planMeta = (code: string) => {
    if (code === 'PRO_FARM') {
      return {
        eyebrow: t.L('Farm Pro', 'កសិករ Pro'),
        tagline: t.L('Higher daily AI chats & photo diagnosis', 'ជជែក AI និងវិភាគរូបភាពដំណាំបានច្រើនជាងមុន'),
      };
    }
    if (code === 'BUSINESS') {
      return {
        eyebrow: t.L('For companies', 'សម្រាប់ក្រុមហ៊ុន'),
        tagline: t.L('Weather data in your own system', 'ទិន្នន័យអាកាសធាតុក្នុងប្រព័ន្ធរបស់អ្នក'),
      };
    }
    return {
      eyebrow: t.L('Starter', 'ចាប់ផ្ដើម'),
      tagline: t.L('Essential daily weather & AI guidance', 'អាកាសធាតុប្រចាំថ្ងៃ និងដំបូន្មាន AI មូលដ្ឋាន'),
    };
  };

  return (
    <div className="flex min-h-[calc(100svh-24px)] items-center justify-center py-2">
      <div className="glass-card relative mx-auto flex w-full max-w-[1380px] flex-col overflow-hidden rounded-[32px] bg-surface/82 p-5 shadow-[0_24px_64px_-20px_rgb(8_28_38/0.28)] backdrop-blur-2xl sm:p-8 lg:p-10">
        {/* Soft Ambient Accent Glow Behind Center Card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-3xl"
          style={{
            background: 'radial-gradient(circle, #38bdf8 0%, #0f5f73 55%, transparent 78%)',
          }}
        />

        {/* Top Utility Bar (Standalone — no sidebar/banner) */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="v2-press inline-flex min-h-9 items-center gap-1 rounded-full bg-well px-3.5 text-[13px] font-semibold text-fg hover:bg-fg/10"
            >
              ← {t.L('Home', 'ទំព័រដើម')}
            </Link>
            <Link
              href="/chat"
              className="v2-press inline-flex min-h-9 items-center gap-1.5 rounded-full bg-well px-3.5 text-[13px] font-semibold text-fg hover:bg-fg/10"
            >
              <IconSparkles size={14} className="text-accent" />
              {t.L('AI Chat', 'ជំនួយការ AI')}
            </Link>
          </div>

          <div className="flex items-center gap-2">
            {subStatus?.effectivePlan && (
              <span className="hidden rounded-full bg-well px-3 py-1.5 text-[12.5px] font-semibold text-fg2 sm:inline-flex">
                {t.L('Active:', 'កំពុងប្រើ៖')}{' '}
                <strong className="ml-1 text-accent">
                  {lang === 'kh' ? subStatus.effectivePlan.nameKh : subStatus.effectivePlan.nameEn}
                </strong>
              </span>
            )}
            <button
              type="button"
              onClick={() => setLang(lang === 'kh' ? 'en' : 'kh')}
              className="v2-press min-h-9 rounded-full bg-well px-3.5 text-[13px] font-semibold text-fg hover:bg-fg/10"
            >
              {lang === 'kh' ? 'EN' : 'ខ្មែរ'}
            </button>
          </div>
        </div>

        {/* Centered Editorial Header */}
        <header className="relative z-10 mx-auto mt-6 max-w-2xl text-center sm:mt-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--lvb-green)] px-3.5 py-1 text-[12px] font-medium text-[var(--lvc-green)]">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
            {t.L('Pay with Bakong KHQR', 'ទូទាត់តាម Bakong KHQR')}
          </span>
          <h1 className="mt-3 text-[28px] font-semibold leading-[1.4] text-fg sm:text-[38px]">
            {t.L('Choose a plan', 'ជ្រើសរើសគម្រោង')}
          </h1>
          <p className="mt-2 text-[14.5px] leading-relaxed text-fg2 sm:text-[15.5px]">
            {t.L(
              'Compare prices and AI question limits.',
              'ប្រៀបធៀបតម្លៃ និងចំនួនសំណួរ AI។',
            )}
          </p>
        </header>

        {errorMsg && (
          <p
            role="alert"
            className="relative z-10 mx-auto mt-4 max-w-xl rounded-2xl bg-[var(--lvb-red)] px-4 py-3 text-center text-[14px] font-medium text-[var(--lvc-red)]"
          >
            {errorMsg}
          </p>
        )}

        {session && pending.length > 0 && (
          <section className="relative z-10 mx-auto mt-4 w-full max-w-xl rounded-2xl border border-hair bg-well px-4 py-3 text-[14px] text-fg">
            <h2 className="font-semibold">{t.L('Unfinished payment', 'ការទូទាត់មិនទាន់បញ្ចប់')}</h2>
            <p className="mt-1 text-[13px] leading-relaxed text-fg2">
              {t.L(
                'If you have already paid, do not pay again. We keep checking, and your plan starts when the payment is confirmed.',
                'បើអ្នកបានបង់ប្រាក់រួចហើយ សូមកុំបង់ម្ដងទៀត។ យើងបន្តពិនិត្យ ហើយគម្រោងរបស់អ្នកនឹងចាប់ផ្ដើមនៅពេលការទូទាត់ត្រូវបានបញ្ជាក់។',
              )}
            </p>
            <ul className="mt-2 space-y-2">
              {pending.map((p) => {
                const plan = plans.find((x) => x.code === p.planCode);
                return (
                  <li key={p.md5} className="flex flex-wrap items-center justify-between gap-2">
                    <span className="tabular-nums">
                      {plan ? (lang === 'kh' ? plan.nameKh : plan.nameEn) : p.planCode} · {p.amount} {p.currency}
                      {p.createdAt && (
                        <span className="block text-[12.5px] text-fg2">
                          {t.L('Created', 'បង្កើតនៅ')} {startedAt.format(new Date(p.createdAt))}
                        </span>
                      )}
                      {p.buyerPaidAt && (
                        <span className="block text-[12.5px] font-medium">
                          {t.L('We are looking for this payment.', 'យើងកំពុងពិនិត្យរកការទូទាត់នេះ។')}
                        </span>
                      )}
                    </span>
                    <span className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={cancelling !== null}
                        onClick={() => void cancelPayment(p)}
                        className="v2-press min-h-10 rounded-full border border-hair px-4 text-[13px] font-medium text-fg disabled:opacity-50"
                      >
                        {cancelling === p.md5 ? t.L('Cancelling…', 'កំពុងបោះបង់…') : t.L('Cancel', 'បោះបង់')}
                      </button>
                      <button
                        type="button"
                        disabled={cancelling !== null}
                        onClick={() => reopen(p)}
                        className="v2-press min-h-10 rounded-full bg-accent px-4 text-[13px] font-medium text-on-accent disabled:opacity-50"
                      >
                        {t.L('Open payment', 'បើកការទូទាត់')}
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Plans */}
        <div className="relative z-10 mt-8 sm:mt-10">
          {plansRes.loading ? (
            <div className="mx-auto max-w-3xl rounded-3xl bg-well/60 p-6">
              <LoadingLines lines={3} height={72} label={t.L('Loading plans…', 'កំពុងផ្ទុកគម្រោង…')} />
            </div>
          ) : plansRes.error ? (
            <div className="mx-auto max-w-xl">
              <MissingNote
                text={t.L('Could not load subscription plans.', 'មិនអាចផ្ទុកបញ្ជីគម្រោងបានទេ។')}
                action={t.L('Try again', 'សាកម្ដងទៀត')}
                onRetry={plansRes.retry}
              />
            </div>
          ) : (
            <div className="mx-auto grid max-w-[1180px] grid-cols-1 items-center gap-5 lg:grid-cols-3">
              {plans.map((plan) => {
                const isCurrent = session ? currentCode === plan.code : plan.code === 'FREE';
                const isFeatured = plan.code === 'PRO_FARM';
                const isFree = plan.priceUsd <= 0;
                const meta = planMeta(plan.code);

                const cardInner = (
                  <div
                    className={`flex h-full flex-col rounded-3xl bg-surface/92 p-6 text-fg backdrop-blur-xl sm:p-7 ${
                      isFeatured ? '' : 'border border-hair shadow-[0_12px_32px_-16px_rgb(8_28_38/0.2)]'
                    }`}
                  >
                    {/* Eyebrow */}
                    <div className="flex items-center justify-between gap-2 text-[12.5px] font-medium text-fg2">
                      <span>{meta.eyebrow}</span>
                      {isCurrent && (
                        <span className="rounded-full bg-well px-2.5 py-0.5 text-[11px] font-medium text-accent">
                          {t.L('Current', 'បច្ចុប្បន្ន')}
                        </span>
                      )}
                    </div>

                    {/* Title & Tagline */}
                    <h2 className="mt-2 text-[26px] font-semibold leading-[1.35] text-fg">
                      {lang === 'kh' ? plan.nameKh : plan.nameEn}
                    </h2>
                    <p className="mt-1 text-[13.5px] text-fg2">{meta.tagline}</p>

                    {/* Side-by-side Pill CTA + Price */}
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                      {isCurrent ? (
                        <span className="inline-flex min-h-10 items-center justify-center rounded-full bg-well px-5 text-[13.5px] font-medium text-fg2">
                          {t.L('Active plan', 'កំពុងប្រើប្រាស់')}
                        </span>
                      ) : isFree || (session && plan.priceUsd < currentPrice) ? (
                        <span className="inline-flex min-h-10 items-center justify-center rounded-full border border-hair px-5 text-[13.5px] font-medium text-fg2">
                          {t.L('Included', 'រួមបញ្ចូលស្រាប់')}
                        </span>
                      ) : !session ? (
                        <Link
                          href="/sign-in"
                          className={`v2-press inline-flex min-h-10 items-center justify-center rounded-full px-5 text-[13.5px] font-medium transition-colors ${
                            isFeatured
                              ? 'bg-accent text-on-accent'
                              : 'border border-fg/25 bg-surface text-fg hover:border-accent hover:text-accent'
                          }`}
                        >
                          {t.L('Sign in', 'ចូលគណនី')}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          disabled={checkingOutCode !== null}
                          onClick={() => void startCheckout(plan.code)}
                          className={`v2-press inline-flex min-h-10 items-center justify-center rounded-full px-5 text-[13.5px] font-medium transition-colors disabled:opacity-50 ${
                            isFeatured
                              ? 'bg-accent text-on-accent hover:opacity-95'
                              : 'border border-fg/25 bg-surface text-fg hover:border-accent hover:text-accent'
                          }`}
                        >
                          {checkingOutCode === plan.code
                            ? t.L('Loading…', 'កំពុងបង្កើត…')
                            : t.L('Upgrade KHQR', 'ទូទាត់ KHQR')}
                        </button>
                      )}

                      <div className="text-right">
                        <p className="text-[24px] font-semibold leading-none tabular-nums text-fg">
                          {isFree ? t.L('$0', '$0') : `$${plan.priceUsd.toFixed(2)}`}
                          <span className="text-[13px] font-medium text-fg2">
                            /{t.digits(plan.durationDays)}
                            {t.L('d', 'ថ្ងៃ')}
                          </span>
                        </p>
                        <p className="mt-1 text-[11px] text-fg2">
                          {isFree ? t.L('Free forever', 'ឥតគិតថ្លៃជារៀងរហូត') : t.L('Bakong KHQR · No auto-renew', 'Bakong KHQR · គ្មានកាត់ប្រាក់ស្វ័យប្រវត្តិ')}
                        </p>
                      </div>
                    </div>

                    {/* Feature List */}
                    <ul className="mt-6 space-y-2.5 border-t border-hair pt-5 text-[13.5px] text-fg">
                      {plan.apiAccess && (
                        <FeatureRow text={t.L('API access: 1000 requests per day, with 100 AI answers', `ការប្រើ API៖ ${t.digits(1000)} សំណើ/ថ្ងៃ រួមទាំងចម្លើយ AI ${t.digits(100)}`)} />
                      )}
                      <FeatureRow
                        text={t.L(
                          `${plan.aiDailyLimit} AI Advisor chats per day`,
                          `ជជែកជាមួយ AI បាន ${t.digits(plan.aiDailyLimit)} ដង/ថ្ងៃ`,
                        )}
                      />
                      <FeatureRow
                        text={t.L(
                          `Save up to ${plan.maxFavoriteLocations} favorite locations`,
                          `រក្សាទុកទីតាំងសំខាន់ៗបាន ${t.digits(plan.maxFavoriteLocations)} កន្លែង`,
                        )}
                      />
                      <FeatureRow
                        text={t.L(
                          'Crop photo diagnosis & real PDF citations',
                          'វិភាគរូបភាពដំណាំ និងបើកមើលឯកសារ PDF',
                        )}
                      />
                      <FeatureRow
                        text={t.L(
                          'Weather warnings in the app',
                          'ការព្រមានអាកាសធាតុក្នុងកម្មវិធី',
                        )}
                      />
                    </ul>
                    {plan.apiAccess && (
                      <Link href="/developers" className="mt-3 inline-flex min-h-11 items-center self-start text-[13.5px] font-medium text-accent hover:underline">
                        {t.L('Read about the API', 'អានអំពី API')}
                      </Link>
                    )}
                  </div>
                );

                if (isFeatured) {
                  return (
                    <article
                      key={plan.code}
                      className="overflow-hidden rounded-3xl border-2 border-accent bg-accent lg:-my-2"
                    >
                      <div className="py-1.5 text-center text-[12px] font-medium text-on-accent">
                        {t.L('Recommended', 'ណែនាំ')}
                      </div>
                      {cardInner}
                    </article>
                  );
                }

                return <article key={plan.code}>{cardInner}</article>;
              })}
            </div>
          )}
        </div>

        {/* Bottom Trust Strip */}
        <footer className="relative z-10 mt-8 flex items-center justify-center gap-2 text-center text-[12.5px] text-fg2">
          <span aria-hidden="true" className="inline-block size-2 rounded-full bg-emerald-500" />
          <span>
            {t.L(
              'Use a banking app that supports KHQR.',
              'ប្រើកម្មវិធីធនាគារដែលគាំទ្រ KHQR។',
            )}
          </span>
        </footer>
      </div>

      {/* Authentic Bakong KHQR Payment Modal */}
      {checkout && (
        <dialog ref={dialogRef} aria-label={t.L('KHQR payment', 'ការទូទាត់ KHQR')}
          onCancel={() => setCheckout(null)}
          onClick={e => { if (e.target === e.currentTarget) setCheckout(null); }}
          className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%_-_2rem)] max-w-[460px] overflow-y-auto rounded-[30px] bg-surface p-0 text-fg backdrop:bg-black/60">
          <div className="relative z-10 w-full max-w-[460px] overflow-hidden rounded-3xl border border-white/25 bg-surface/95 shadow-[0_30px_80px_-15px_rgba(0,0,0,0.55)] backdrop-blur-2xl">
            {/* Official KHQR Red Header with subtle diagonal sheen */}
            <div className="relative flex items-center justify-between overflow-hidden bg-gradient-to-r from-[#d91e2a] to-[#e82936] px-5 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <span className="rounded-lg bg-white px-2.5 py-0.5 text-[13px] font-black tracking-wider text-[#d91e2a] shadow-xs">
                  KHQR
                </span>
                <div>
                  <p className="text-[14px] font-bold leading-tight">{t.L('Bakong Cambodia', 'បាគង កម្ពុជា')}</p>
                  <p className="text-[11px] text-white/80">{t.L('Instant QR Payment', 'ទូទាត់ភ្លាមៗតាម QR')}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCheckout(null)}
                aria-label={t.L('Close', 'បិទ')}
                className="v2-press grid size-11 place-items-center rounded-full bg-white/15 transition-colors hover:bg-white/25"
              >
                <IconClose size={16} />
              </button>
            </div>

            <div className="p-5 sm:p-6">
              {errorMsg && <p role="alert" className="mb-3 text-sm text-fg">{errorMsg}</p>}
              {bankLimit && !settled && !personLooks && secondsLeft > 0 && (
                <p role="status" className="mb-3 rounded-xl bg-[var(--lvb-yellow)] px-3.5 py-2.5 text-[13.5px] leading-relaxed text-[var(--lvc-yellow)]">
                  {t.L(
                    'Bakong cannot confirm payments by itself right now. You can still pay. After that, press “I’ve paid”, and a person will look for your payment before your plan starts. This can take some hours.',
                    'ឥឡូវនេះ Bakong មិនអាចបញ្ជាក់ការទូទាត់ដោយស្វ័យប្រវត្តិបានទេ។ អ្នកនៅតែអាចបង់ប្រាក់បាន។ ក្រោយពេលបង់រួច សូមចុច «បានទូទាត់ហើយ» រួចមនុស្សម្នាក់នឹងពិនិត្យរកការទូទាត់របស់អ្នក មុនពេលគម្រោងចាប់ផ្ដើម។ វាអាចប្រើពេលប៉ុន្មានម៉ោង។',
                  )}
                </p>
              )}
              {paymentResult?.subscriptionActivated ? (
                <div className="space-y-4 py-4 text-center">
                  <span className="mx-auto grid size-16 place-items-center rounded-full bg-[var(--lvb-green)] text-[var(--lvc-green)]">
                    <IconCheck size={32} />
                  </span>
                  <h3 className="text-[20px] font-semibold text-fg">
                    {t.L('Payment confirmed', 'ការទូទាត់បានជោគជ័យ')}
                  </h3>
                  <p className="text-[14.5px] text-fg2">
                    {t.L(
                      'Your plan is now active and your daily AI limit has been upgraded.',
                      'គម្រោងរបស់អ្នកត្រូវបានដំណើរការ ហើយដែនកំណត់ AI ប្រចាំថ្ងៃត្រូវបានដំឡើងហើយ។',
                    )}
                  </p>
                  <div className="flex gap-2 pt-2">
                    <Link
                      href="/chat"
                      onClick={() => setCheckout(null)}
                      className="v2-press flex min-h-11 flex-1 items-center justify-center rounded-full bg-accent text-[15px] font-medium text-on-accent"
                    >
                      {t.L('Open AI Chat', 'បើកជំនួយការ AI')}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setCheckout(null)}
                      className="v2-press min-h-11 rounded-full bg-well px-5 text-[14px] font-medium text-fg"
                    >
                      {t.L('Done', 'រួចរាល់')}
                    </button>
                  </div>
                </div>
              ) : personLooks ? (
                <div className="space-y-3 text-center">
                  <div role="status" className="space-y-2">
                    <h3 className="text-[18px] font-semibold text-fg">{t.L('We are looking for your payment', 'យើងកំពុងពិនិត្យរកការទូទាត់របស់អ្នក')}</h3>
                    <p className="text-[14px] leading-relaxed text-fg2">
                      {t.L(
                        'Thank you. Bakong cannot confirm it by itself right now, so a person will look for it. Your plan starts as soon as the payment is found, tomorrow at the latest in most cases.',
                        'សូមអរគុណ។ ឥឡូវនេះ Bakong មិនអាចបញ្ជាក់ដោយស្វ័យប្រវត្តិបានទេ ដូច្នេះមនុស្សម្នាក់នឹងពិនិត្យរកវា។ គម្រោងរបស់អ្នកនឹងចាប់ផ្ដើមភ្លាមៗនៅពេលរកឃើញការទូទាត់ ជាធម្មតាយ៉ាងយូរនៅថ្ងៃស្អែក។',
                      )}
                    </p>
                    <p className="text-[14px] font-medium text-fg">{t.L('Do not pay again. You can close this page.', 'សូមកុំបង់ម្ដងទៀត។ អ្នកអាចបិទទំព័រនេះបាន។')}</p>
                  </div>
                  <button type="button" onClick={() => setCheckout(null)}
                    className="v2-press min-h-11 w-full rounded-xl bg-accent px-4 text-[14px] font-semibold text-on-accent">
                    {t.L('Close', 'បិទ')}
                  </button>
                  <div className="border-t border-hair pt-3">
                    <p className="text-[13.5px] text-fg2">{t.L('Have not paid yet?', 'មិនទាន់បានបង់ប្រាក់ទេ?')}</p>
                    <button type="button" disabled={cancelling !== null}
                      className="mt-2 min-h-11 rounded-xl border border-hair bg-well px-4 text-fg disabled:opacity-50"
                      onClick={() => void cancelPayment(checkout)}>
                      {cancelling ? t.L('Cancelling…', 'កំពុងបោះបង់…') : t.L('Cancel this payment', 'បោះបង់ការទូទាត់នេះ')}
                    </button>
                  </div>
                </div>
              ) : settled || secondsLeft === 0 ? (
                <div className="space-y-3 text-center">
                  <p role="status">{paymentResult?.status === 'PAID'
                    ? t.L('Payment received. Check your subscription.', 'បានទទួលប្រាក់។ សូមពិនិត្យការជាវរបស់អ្នក។')
                    : t.L('This QR code has ended. Do not pay with it. If you have already paid, we keep checking and your plan starts when the payment is confirmed.', 'កូដ QR នេះផុតកំណត់ហើយ។ សូមកុំបង់ប្រាក់តាមកូដនេះ។ បើអ្នកបានបង់រួចហើយ យើងបន្តពិនិត្យ ហើយគម្រោងរបស់អ្នកនឹងចាប់ផ្ដើមនៅពេលការទូទាត់ត្រូវបានបញ្ជាក់។')}</p>
                  {!settled && <button type="button" disabled={checkingStatus}
                    className="min-h-11 rounded-xl bg-accent px-4 text-on-accent"
                    onClick={() => void verifyNow(checkout.md5, true)}>
                    {t.L("I've paid — Check status", 'បានទូទាត់ហើយ — ពិនិត្យ')}
                  </button>}
                  {!paymentResult?.subscriptionActivated && !['PAID', 'FAILED'].includes(paymentResult?.status ?? '') && (
                    <div className="border-t border-hair pt-3">
                      <p className="text-[13.5px] text-fg2">{t.L('Have not paid yet?', 'មិនទាន់បានបង់ប្រាក់ទេ?')}</p>
                      <button type="button" disabled={checkingOutCode !== null}
                        className="mt-2 min-h-11 rounded-xl border border-hair bg-well px-4 text-fg disabled:opacity-50"
                        onClick={() => void startCheckout(checkout.planCode)}>
                        {t.L('Make a new QR code', 'បង្កើតកូដ QR ថ្មី')}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* High-contrast KHQR Ticket Card */}
                  <div className="overflow-hidden rounded-2xl border border-hair bg-white text-[#0f2236] shadow-sm">
                    <div className="flex items-center justify-between border-b border-dashed border-slate-200 px-4 py-3">
                      <div className="text-left">
                        <p className="text-[12px] font-medium text-slate-500">
                          {t.L('Merchant', 'ឈ្មោះគណនី')}
                        </p>
                        <p className="text-[14px] font-bold text-[#0f2236]">Cambodia Weather AI</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[24px] font-extrabold leading-none tabular-nums text-[#0f2236]">
                          ${checkout.amount.toFixed(2)}
                        </p>
                        <p className="mt-0.5 text-[11px] font-semibold text-slate-500">{checkout.currency}</p>
                      </div>
                    </div>

                    <div className="flex flex-col items-center px-4 py-5">
                      <div className="relative inline-flex items-center justify-center">
                        {qrDataUrl ? (
                          <>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={qrDataUrl} alt="Bakong KHQR Code" className="h-auto w-full max-w-[250px]" />
                          </>
                        ) : (
                          <div className="grid size-[224px] place-items-center text-sm text-slate-500">
                            {t.L('Rendering QR…', 'កំពុងបង្ហាញ QR…')}
                          </div>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                        {['Bakong', 'ABA', 'ACLEDA', 'Wing', 'Canadia'].map((bank) => (
                          <span
                            key={bank}
                            className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600"
                          >
                            {bank}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Live Status & Timer */}
                  <div className="mt-4 flex items-center justify-between rounded-xl bg-well px-3.5 py-2.5 text-[13px]">
                    <span className="inline-flex items-center gap-2 font-medium text-fg">
                      <span aria-hidden="true" className="size-2 rounded-full bg-amber-500 motion-safe:animate-pulse" />
                      {t.L('Waiting for payment…', 'កំពុងរង់ចាំការទូទាត់…')}
                    </span>
                    <span className="font-mono text-[12.5px] font-semibold text-fg2">
                      {formatTimer(secondsLeft)}
                    </span>
                  </div>

                  {!bankLimit && (
                    <p className="mt-2 text-center text-[12.5px] text-fg2">
                      {t.L(
                        'After you pay, the plan usually starts within a minute or two.',
                        'ក្រោយពេលបង់ប្រាក់ គម្រោងជាធម្មតាចាប់ផ្ដើមក្នុងមួយ ឬពីរនាទី។',
                      )}
                    </p>
                  )}

                  {/* Actions */}
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      disabled={checkingStatus || settled}
                      onClick={() => void verifyNow(checkout.md5, true)}
                      className="v2-press min-h-11 flex-1 rounded-xl bg-accent px-4 text-[14px] font-semibold text-on-accent shadow-sm disabled:opacity-50"
                    >
                      {checkingStatus
                        ? t.L('Checking…', 'កំពុងពិនិត្យ…')
                        : t.L("I've paid — Check status", 'បានទូទាត់ហើយ — ពិនិត្យ')}
                    </button>
                    {qrDataUrl && (
                      <a
                        href={qrDataUrl}
                        download={`cambodia-weather-khqr-${checkout.planCode.toLowerCase()}.png`}
                        className="v2-press inline-flex min-h-11 items-center justify-center rounded-xl border border-hair bg-well px-3.5 text-[13.5px] font-semibold text-fg hover:bg-fg/10"
                      >
                        {t.L('Save QR', 'រក្សាទុក QR')}
                      </a>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}

function FeatureRow({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-2">
      <IconCheck size={15} className="mt-0.5 shrink-0 text-accent" />
      <span>{text}</span>
    </li>
  );
}
