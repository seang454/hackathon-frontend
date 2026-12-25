'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { env } from '@/config/env';
import { useLanguage } from '@/providers/LanguageProvider';
import { useAppState } from '@/providers/AppStateProvider';
import { IconBell, IconChevronRight, IconSparkles } from '@/components/ui/Icons';
import { buildItems, DISCLAIMER, LOADING, nextFeed, OFFICIAL_LINKS, type Feed, type NotifItem } from '@/lib/domain/notifications';
import { AnimatedTabPanel, DURATION_FAST, DURATION_TAB_PANEL, MOTION_EASE, SlidingPillTabs } from '@/components/motion';

type Category = 'all' | 'weather' | 'system';

interface ApiSubscription {
  id: number;
  userId: number;
  channel: string;
  locationCode: string;
  target: string;
}

interface Feeds {
  /** Place and account the data belongs to. Data for anything else is never shown. */
  key: string;
  alerts: Feed;
  logs: Feed;
  subs: ApiSubscription[];
}

/** The rows, or null when they could not be read. */
async function readList(path: string, token: string | undefined, signal: AbortSignal): Promise<unknown[] | null> {
  // AbortSignal.any would be shorter, but older Android browsers do not have it.
  const request = new AbortController();
  const stop = () => request.abort();
  const timer = window.setTimeout(stop, 8000);
  signal.addEventListener('abort', stop);
  try {
    const r = await fetch(`${env.apiUrl}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      cache: 'no-store',
      signal: request.signal,
    });
    const body: unknown = r.ok ? await r.json() : null;
    return Array.isArray(body) ? body : null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
    signal.removeEventListener('abort', stop);
  }
}

const READ_STORAGE_KEY = 'cw_read_notifs_v1';

function loadReadIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(READ_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x): x is string => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function saveReadIds(ids: Set<string>) {
  if (typeof window === 'undefined') return;
  try {
    const arr = Array.from(ids).slice(-150);
    window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(arr));
  } catch {
    /* ignore quota errors */
  }
}

function formatRelativeTime(iso: string, lang: 'en' | 'kh', digits: (n: number | string) => string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return lang === 'kh' ? 'ឥឡូវនេះ' : 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return lang === 'kh' ? `${digits(mins)} នាទីមុន` : `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return lang === 'kh' ? `${digits(hrs)} ម៉ោងមុន` : `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return lang === 'kh' ? `${digits(days)} ថ្ងៃមុន` : `${days}d ago`;
}

function SemanticIcon({ tone }: { tone: NotifItem['tone'] }) {
  if (tone === 'telegram') {
    return (
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#2AABEE]/14 text-[#2AABEE]">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
        </svg>
      </span>
    );
  }
  if (tone === 'emerald') {
    return (
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-emerald-500/14 text-emerald-700 dark:text-emerald-300">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <path d="m3 7 9 6 9-6" />
        </svg>
      </span>
    );
  }
  if (tone === 'danger') {
    return (
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--lvb-red)] text-[var(--lvc-red)]">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m10.29 3.86-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.71-3.14l-8-14a2 2 0 0 0-3.42 0Z" />
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
        </svg>
      </span>
    );
  }
  if (tone === 'warn') {
    return (
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--lvb-yellow)] text-[var(--lvc-yellow)]">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
          <path d="M16 14v6" />
          <path d="M8 14v6" />
          <path d="M12 16v6" />
        </svg>
      </span>
    );
  }
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent/14 text-accent">
      <IconBell size={18} />
    </span>
  );
}

interface NotificationBellProps {
  /** Use light/white trigger styling over the dark Home hero banner before scrolling. */
  overDark?: boolean;
}

/**
 * Header Notification Bell & Tabbed Popover with 3-part expandable alert cards
 * (What's happening, Potential impact on people & crops, What to do). Every warning comes from the backend.
 */
export function NotificationBell({ overDark = false }: NotificationBellProps) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const { t, lang } = useLanguage();
  const { session, communeCode } = useAppState();

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Category>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [readIds, setReadIds] = useState<Set<string>>(() => loadReadIds());
  const [feeds, setFeeds] = useState<Feeds | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);

  const token = session?.token;
  const feedKey = `${communeCode}|${session?.userId ?? ''}`;
  // Data for the previous place or account disappears in the same render as the change.
  const current = feeds?.key === feedKey ? feeds : null;

  const refresh = useCallback(
    async (signal: AbortSignal) => {
      const [alerts, logs, subs] = await Promise.all([
        readList(`/alerts?code=${encodeURIComponent(communeCode)}`, token, signal),
        token ? readList('/notifications/logs', token, signal) : Promise.resolve([]),
        token ? readList('/notifications/subscriptions', token, signal) : Promise.resolve([]),
      ]);
      if (signal.aborted) return;
      setFeeds((prev) => {
        const same = prev?.key === feedKey ? prev : null;
        return {
          key: feedKey,
          alerts: nextFeed(same?.alerts ?? LOADING, alerts),
          logs: nextFeed(same?.logs ?? LOADING, logs),
          subs: (subs as ApiSubscription[] | null) ?? same?.subs ?? [],
        };
      });
    },
    [communeCode, feedKey, token],
  );

  useEffect(() => {
    const requests = new AbortController();
    void refresh(requests.signal);
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refresh(requests.signal);
    }, 60_000);
    return () => {
      window.clearInterval(id);
      requests.abort();
    };
  }, [refresh]);

  useEffect(() => {
    if (!open) return;
    const requests = new AbortController();
    void refresh(requests.signal);
    return () => requests.abort();
  }, [open, refresh]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const loading = !current;
  const alertsUnavailable = current?.alerts.state === 'unavailable';
  const logsUnavailable = current?.logs.state === 'unavailable';

  // Backend alerts and delivery records only. Forecast cards and drills never reach this list.
  const items = useMemo<NotifItem[]>(
    () => (current ? buildItems(current.alerts.data, current.logs.data, communeCode, Date.now()) : []),
    [current, communeCode],
  );

  const unreadCount = useMemo(() => items.filter((i) => !readIds.has(i.id)).length, [items, readIds]);

  const filteredItems = useMemo(() => {
    if (tab === 'all') return items;
    return items.filter((i) => i.category === tab);
  }, [items, tab]);

  const tabIndex = tab === 'all' ? 0 : tab === 'weather' ? 1 : 2;

  const markRead = (id: string) => {
    setReadIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      saveReadIds(next);
      return next;
    });
  };

  const markAllRead = () => {
    setReadIds((prev) => {
      const next = new Set(prev);
      for (const item of items) next.add(item.id);
      saveReadIds(next);
      return next;
    });
  };

  const mySubs = useMemo(
    () => (session ? (current?.subs ?? []).filter((s) => s.userId === session.userId) : []),
    [current, session],
  );
  const hasTelegram = mySubs.some((s) => s.channel === 'TELEGRAM');
  const hasEmail = mySubs.some((s) => s.channel === 'EMAIL');

  return (
    <div ref={rootRef} className="relative">
      {/* Header Bell Trigger (rounded-full) */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          unreadCount > 0
            ? t.L(`Notifications (${unreadCount} unread)`, `ការជូនដំណឹង (${t.digits(unreadCount)} មិនទាន់អាន)`)
            : t.L('Notifications', 'ការជូនដំណឹង')
        }
        className={`v2-press relative grid size-9 place-items-center rounded-full transition-colors duration-150 ${
          overDark
            ? 'text-white hover:bg-white/15'
            : 'text-fg hover:bg-fg/10'
        }`}
      >
        <IconBell size={17} />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[var(--lvc-red)] px-1 text-[10.5px] font-semibold leading-none text-white ring-2 ring-surface tabular-nums"
          >
            {unreadCount > 9 ? '9+' : t.digits(unreadCount)}
          </span>
        )}
      </button>

      {/* Notification Popover (24px / rounded-3xl, mobile-safe inset sheet) */}
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label={t.L('Notifications', 'ការជូនដំណឹង')}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -4 }}
            transition={{ duration: reduce ? 0.08 : DURATION_TAB_PANEL, ease: MOTION_EASE }}
            className="fixed inset-x-3 top-[72px] z-50 flex max-h-[calc(100svh-176px)] flex-col overflow-hidden rounded-3xl border border-hair bg-surface text-fg shadow-[0_18px_48px_-14px_rgb(16_34_44/0.28)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:max-h-[calc(100svh-96px)] sm:w-[420px]"
          >
            {/* Top Header */}
            <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-2.5">
              <div className="flex items-center gap-2">
                <h2 className="text-[16px] font-semibold leading-relaxed text-fg">
                  {t.L('Notifications', 'ការជូនដំណឹង')}
                </h2>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-accent/14 px-2 py-0.5 text-[11.5px] font-medium leading-relaxed text-accent tabular-nums">
                    {t.digits(unreadCount)}
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="v2-press cursor-pointer rounded-full px-2.5 py-1 text-[12px] font-medium leading-relaxed text-accent transition-colors duration-150 hover:bg-well"
                >
                  {t.L('Mark all read', 'សម្គាល់ថាបានអានទាំងអស់')}
                </button>
              )}
            </div>

            {/* Sliding Category Tabs */}
            <div className="px-4 pb-3">
              <SlidingPillTabs
                label={t.L('Filter notifications', 'ត្រងការជូនដំណឹង')}
                variant="surface"
                value={tab}
                onChange={setTab}
                options={[
                  { value: 'all', label: t.L('All', 'ទាំងអស់') },
                  { value: 'weather', label: t.L('Weather', 'អាកាសធាតុ') },
                  { value: 'system', label: t.L('System', 'ប្រព័ន្ធ') },
                ]}
                className="w-full"
              />
            </div>

            {/* Filtered List with Directional Slide & Expandable 3-Part Cards */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-hair/70 px-3 py-2.5">
              {((tab !== 'system' && alertsUnavailable) || (tab !== 'weather' && logsUnavailable)) && (
                <p role="status" className="mb-2 rounded-2xl bg-well px-3 py-2.5 text-[12.5px] leading-relaxed text-fg">
                  {tab !== 'system' && alertsUnavailable
                    ? t.L(
                        'We could not check for alerts just now. This does not mean the weather is safe.',
                        'ពេលនេះយើងមិនអាចពិនិត្យការជូនដំណឹងបានទេ។ នេះមិនមានន័យថាអាកាសធាតុមានសុវត្ថិភាពទេ។',
                      )
                    : t.L('We could not load your message history just now.', 'ពេលនេះមិនអាចផ្ទុកប្រវត្តិសាររបស់អ្នកបានទេ។')}
                </p>
              )}
              <AnimatedTabPanel activeKey={tab} index={tabIndex} animateHeight={false}>
                {loading && items.length === 0 ? (
                  <div className="space-y-2 p-1">
                    {[0, 1, 2].map((k) => (
                      <div key={k} className="flex items-center gap-3 rounded-2xl bg-well/60 p-3">
                        <div className="size-10 shrink-0 rounded-full bg-hair" />
                        <div className="flex-1 space-y-1.5">
                          <div className="h-3.5 w-2/3 rounded-full bg-hair" />
                          <div className="h-3 w-full rounded-full bg-hair/70" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : filteredItems.length === 0 ? (
                  <div className="px-4 py-8 text-center">
                    <p className="text-[14.5px] font-medium leading-relaxed text-fg">
                      {tab !== 'system' && alertsUnavailable
                        ? t.L('Alerts are unavailable', 'មិនអាចបង្ហាញការជូនដំណឹងបានទេ')
                        : tab === 'weather'
                          ? t.L('No active alerts for this place', 'មិនមានការជូនដំណឹងសម្រាប់ទីនេះទេ')
                          : t.L('No notifications yet', 'មិនទាន់មានការជូនដំណឹងថ្មីទេ')}
                    </p>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-fg2">
                      {tab === 'system'
                        ? t.L(
                            'Telegram and Email connection and delivery updates will appear here.',
                            'ការភ្ជាប់ និងការផ្ញើតាម Telegram និង Email នឹងបង្ហាញនៅទីនេះ។',
                          )
                        : t.L(
                            'Our checks are experimental, so this is not an official all-clear. Follow MOWRAM / NCDM.',
                            'ការពិនិត្យរបស់យើងនៅជាការពិសោធន៍ ដូច្នេះនេះមិនមែនជាការបញ្ជាក់ផ្លូវការថាមានសុវត្ថិភាពទេ។ សូមតាមដាន MOWRAM / NCDM។',
                          )}
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {filteredItems.map((item) => {
                      const unread = !readIds.has(item.id);
                      const title = item.title[lang];
                      const happening = item.happening[lang];
                      const impact = item.impact?.[lang];
                      const solution = item.solution?.[lang];
                      const explanation = item.explanation?.[lang];
                      const hasDetails = Boolean(impact || solution || item.facts);
                      const isExpanded = expandedId === item.id;
                      const relTime = formatRelativeTime(item.timestamp, lang, (n) => t.digits(n));

                      return (
                        <li key={item.id} className={`rounded-2xl border transition-colors duration-150 ${
                          unread
                            ? 'border-accent/25 bg-well/80'
                            : 'border-hair/70 bg-well/35 hover:bg-well/60'
                        }`}>
                          <button
                            type="button"
                            onClick={() => {
                              markRead(item.id);
                              if (hasDetails) {
                                setExpandedId((prev) => (prev === item.id ? null : item.id));
                              } else {
                                setOpen(false);
                                router.push(item.href);
                              }
                            }}
                            aria-expanded={hasDetails ? isExpanded : undefined}
                            className="flex w-full cursor-pointer items-start gap-3 p-3 text-left"
                          >
                            <SemanticIcon tone={item.tone} />

                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                                  <span className="min-w-0 text-[13.5px] font-semibold leading-relaxed text-fg">
                                    {title}
                                  </span>
                                  {item.aiAnalyzed && (
                                    <span className="inline-flex items-center gap-0.5 rounded-full bg-accent/14 px-2 py-0.5 text-[10.5px] font-medium leading-relaxed text-accent">
                                      <IconSparkles size={10} />
                                      {t.L('AI', 'AI')}
                                    </span>
                                  )}
                                  {unread && (
                                    <span
                                      aria-label={t.L('Unread', 'មិនទាន់អាន')}
                                      className="size-2 shrink-0 rounded-full bg-accent"
                                    />
                                  )}
                                </div>
                                {relTime && (
                                  <span className="shrink-0 text-[11px] font-medium leading-relaxed text-fg2 tabular-nums">
                                    {relTime}
                                  </span>
                                )}
                              </div>

                              {/* Part 1: What's happening */}
                              <p className={`mt-0.5 text-[12.5px] leading-relaxed text-fg2 ${isExpanded ? '' : 'line-clamp-2'}`}>
                                {happening}
                              </p>

                              {/* Quick expand hint / channel tag */}
                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                {item.channel && (
                                  <span className="inline-block rounded-full bg-surface px-2 py-0.5 text-[10.5px] font-medium text-fg2 ring-1 ring-hair">
                                    {item.channel === 'TELEGRAM' ? 'Telegram' : 'Email'}
                                  </span>
                                )}
                                {item.severity && (
                                  <span className="inline-block rounded-full bg-surface px-2 py-0.5 text-[10.5px] font-medium text-fg ring-1 ring-hair">
                                    {item.severity[lang]}
                                  </span>
                                )}
                                {item.unconfirmed && (
                                  <span className="inline-block rounded-full bg-surface px-2 py-0.5 text-[10.5px] font-medium text-fg2 ring-1 ring-hair">
                                    {t.L('Not confirmed by the latest check', 'ការពិនិត្យចុងក្រោយមិនអាចបញ្ជាក់បាន')}
                                  </span>
                                )}
                                {hasDetails && (
                                  <span className="text-[11px] font-medium text-accent">
                                    {isExpanded
                                      ? t.L('Hide impact & advice', 'បង្រួមព័ត៌មានលម្អិត')
                                      : t.L('View impact & what to do', 'មើលផលប៉ះពាល់ និងវិធីការពារ')}
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>

                          {/* Expandable Part 2 (Impact) & Part 3 (Solution) */}
                          <AnimatePresence initial={false}>
                            {hasDetails && isExpanded && (
                              <motion.div
                                initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                                transition={{ duration: reduce ? 0.08 : DURATION_FAST, ease: MOTION_EASE }}
                                className="overflow-hidden"
                              >
                                <div className="space-y-2 border-t border-hair/70 px-3 pt-2.5 pb-3">
                                  {impact && (
                                    <div className="rounded-xl bg-surface/90 px-3 py-2 text-[12.5px] leading-relaxed">
                                      <p className="text-[11px] font-semibold text-fg2">
                                        {t.L('Potential impact (People & Crops)', 'ផលប៉ះពាល់ចំពោះមនុស្ស និងដំណាំ')}
                                      </p>
                                      <p className="mt-0.5 text-fg">{impact}</p>
                                    </div>
                                  )}
                                  {solution && (
                                    <div
                                      className="rounded-xl px-3 py-2 text-[12.5px] leading-relaxed"
                                      style={{ background: 'var(--lvb-green)' }}
                                    >
                                      <p className="text-[11px] font-semibold" style={{ color: 'var(--lvc-green)' }}>
                                        {t.L('What to do', 'វិធីការពារ និងដោះស្រាយ')}
                                      </p>
                                      <p className="mt-0.5 text-fg">{solution}</p>
                                    </div>
                                  )}
                                  {explanation && (
                                    <div className="rounded-xl border border-hair/70 px-3 py-2 text-[12.5px] leading-relaxed">
                                      <p className="text-[11px] font-semibold text-fg2">
                                        💡 {t.L('AI explanation (it can be wrong)', 'ការពន្យល់ដោយ AI (អាចមានកំហុស)')}
                                      </p>
                                      <p className="mt-0.5 text-fg">{explanation}</p>
                                    </div>
                                  )}
                                  {item.facts && (
                                    <div className="px-1 text-[12px] leading-relaxed text-fg2">
                                      <dl className="space-y-0.5">
                                        {item.facts.map((f) => (
                                          <div key={f.label.en} className="flex flex-wrap gap-x-1.5">
                                            <dt className="font-semibold">{f.label[lang]}:</dt>
                                            <dd className="min-w-0 text-fg">{f.value[lang]}</dd>
                                          </div>
                                        ))}
                                      </dl>
                                      <p className="mt-2">{DISCLAIMER}</p>
                                      <p className="mt-1 flex flex-wrap gap-x-3">
                                        {OFFICIAL_LINKS.map((l) => (
                                          <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="py-1 font-medium text-accent underline underline-offset-2">
                                            {l.label}
                                          </a>
                                        ))}
                                      </p>
                                    </div>
                                  )}
                                  <div className="flex justify-end pt-0.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpen(false);
                                        router.push(item.href);
                                      }}
                                      className="v2-press inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1 text-[11.5px] font-medium text-accent ring-1 ring-hair transition-colors duration-150 hover:bg-well"
                                    >
                                      <span>{t.L('Open full advice', 'មើលការណែនាំពេញលេញ')}</span>
                                      <IconChevronRight size={12} />
                                    </button>
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </AnimatedTabPanel>
            </div>

            {/* Footer: Telegram & Email Alert Delivery Alignment */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hair/70 bg-well/55 px-4 py-3">
              <div className="flex flex-wrap items-center gap-1.5 text-[12px] leading-relaxed text-fg2">
                {hasTelegram || hasEmail ? (
                  <>
                    {hasTelegram && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 font-medium text-emerald-700 dark:text-emerald-300">
                        ✓ Telegram
                      </span>
                    )}
                    {hasEmail && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 font-medium text-emerald-700 dark:text-emerald-300">
                        ✓ Email
                      </span>
                    )}
                  </>
                ) : (
                  <span>
                    {t.L('Get instant Telegram & Email alerts', 'ទទួលការព្រមានតាម Telegram និង Email')}
                  </span>
                )}
              </div>
              <Link
                href="/sign-in"
                onClick={() => setOpen(false)}
                className="v2-press inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1 text-[12px] font-medium leading-relaxed text-accent ring-1 ring-hair transition-colors duration-150 hover:border-accent/40 hover:bg-well"
              >
                {hasTelegram || hasEmail
                  ? t.L('Manage alerts', 'គ្រប់គ្រងការព្រមាន')
                  : t.L('Connect now', 'ភ្ជាប់ឥឡូវ')}
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
