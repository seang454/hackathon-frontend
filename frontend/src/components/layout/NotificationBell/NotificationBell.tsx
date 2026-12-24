'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { env } from '@/config/env';
import { useLanguage } from '@/providers/LanguageProvider';
import { useAppState } from '@/providers/AppStateProvider';
import { useWeather } from '@/providers/WeatherProvider';
import { IconBell, IconChevronRight, IconSparkles } from '@/components/ui/Icons';
import { alertText } from '@/lib/domain/warningStatus';
import { makeT } from '@/lib/i18n/translate';
import { AnimatedTabPanel, DURATION_FAST, DURATION_TAB_PANEL, MOTION_EASE, SlidingPillTabs } from '@/components/motion';

type Category = 'all' | 'weather' | 'system';

interface ApiWeatherAlert {
  id: number;
  locationCode: string;
  metric: string;
  observedValue?: number | null;
  threshold?: number | null;
  severity: string;
  messageEn: string;
  messageKh: string;
  happeningEn?: string | null;
  happeningKh?: string | null;
  impactEn?: string | null;
  impactKh?: string | null;
  solutionEn?: string | null;
  solutionKh?: string | null;
  aiAnalyzed?: boolean;
  triggeredAt: string;
  active: boolean;
}

interface ApiNotificationLog {
  id: number;
  subscriptionId?: number | null;
  channel: string;
  target: string;
  message: string;
  status: string;
  sentAt: string;
  errorMessage?: string | null;
}

interface ApiSubscription {
  id: number;
  userId: number;
  channel: string;
  locationCode: string;
  target: string;
}

interface NotifItem {
  id: string;
  category: 'weather' | 'system';
  tone: 'danger' | 'warn' | 'teal' | 'emerald' | 'telegram';
  titleEn: string;
  titleKh: string;
  happeningEn: string;
  happeningKh: string;
  impactEn?: string;
  impactKh?: string;
  solutionEn?: string;
  solutionKh?: string;
  aiAnalyzed?: boolean;
  timestamp: string;
  channel?: 'TELEGRAM' | 'EMAIL';
  href: string;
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

function metricMeta(metric: string): {
  en: string;
  kh: string;
  tone: NotifItem['tone'];
  impactEn: string;
  impactKh: string;
  solutionEn: string;
  solutionKh: string;
} {
  const m = metric.toUpperCase();
  if (m.includes('FLOOD') || m.includes('RIVER')) {
    return {
      en: 'Flood Risk Alert',
      kh: 'ការព្រមានហានិភ័យទឹកជំនន់',
      tone: 'danger',
      impactEn: 'Low-lying roads and homes may flood; riverfront seedlings risk waterlogging.',
      impactKh: 'ផ្លូវ និងផ្ទះតំបន់ទំនាបអាចលិចទឹក ហើយកូនស្រូវ ឬដំណាំតាមមាត់ទន្លេងាយខូចខាត។',
      solutionEn: 'Avoid fast-moving water, move valuables to higher ground, and clear farm drainage.',
      solutionKh: 'ជៀសវាងឆ្លងទឹកហូរខ្លាំង លើកសម្ភារៈទៅទីទួលខ្ពស់ និងបើកប្រឡាយបង្ហូរទឹកក្នុងស្រែ។',
    };
  }
  if (m.includes('RAIN') || m.includes('STORM') || m.includes('PRECIP')) {
    return {
      en: 'Heavy Rain Alert',
      kh: 'ការព្រមានភ្លៀងធ្លាក់ខ្លាំង',
      tone: 'warn',
      impactEn: 'Slippery roads and localized flooding; freshly sprayed chemicals may wash off and drying grain can spoil.',
      impactKh: 'ផ្លូវរអិល ងាយលិចទឹក និងអាចលាងជម្រះថ្នាំ/ជីដែលទើបបាញ់ ព្រមទាំងធ្វើឱ្យស្រូវហាលសើមខូច។',
      solutionEn: 'Drive carefully, pause spraying today, cover drying grain, and keep field drainage clear.',
      solutionKh: 'បើកបរដោយប្រុងប្រយ័ត្ន ផ្អាកបាញ់ថ្នាំថ្ងៃនេះ គ្របកសិផលហាល និងសម្អាតប្រឡាយបង្ហូរទឹក។',
    };
  }
  if (m.includes('HEAT') || m.includes('TEMP')) {
    return {
      en: 'Extreme Heat Warning',
      kh: 'ការព្រមានរលកកម្ដៅខ្លាំង',
      tone: 'danger',
      impactEn: 'High risk of heat exhaustion and dehydration outdoors; crops face moisture stress and rapid soil drying.',
      impactKh: 'ងាយអស់កម្លាំង ឬខ្វះជាតិទឹកពេលនៅក្រៅយូរ ហើយដំណាំឆាប់ស្វិតស្លឹក និងដីស្ងួតលឿន។',
      solutionEn: 'Drink water often, rest in shade 11 AM–3 PM, and irrigate crops early morning or evening.',
      solutionKh: 'ផឹកទឹកឱ្យបានច្រើន សម្រាកនៅម្លប់ម៉ោង ១១ ព្រឹក–៣ រសៀល និងស្រោចទឹកពេលព្រឹក ឬល្ងាច។',
    };
  }
  if (m.includes('WIND')) {
    return {
      en: 'Strong Wind Alert',
      kh: 'ការព្រមានខ្យល់បក់ខ្លាំង',
      tone: 'warn',
      impactEn: 'Loose roofs and branches may fall; crops risk lodging and spray chemicals will drift off target.',
      impactKh: 'អាចបោកបក់មែកឈើ ឬដំបូលមិនរឹងមាំ ហើយដំណាំអាចដួលរលំ និងថ្នាំបាញ់ហើររសាត់ខុសគោលដៅ។',
      solutionEn: 'Stay clear of tall trees, secure shelters, and hold off spraying until winds calm.',
      solutionKh: 'ជៀសវាងឈរក្រោមដើមឈើធំ ចងរឹតដំបូល និងផ្អាកការបាញ់ថ្នាំរហូតដល់ខ្យល់ស្ងប់។',
    };
  }
  if (m.includes('UV')) {
    return {
      en: 'High UV Index',
      kh: 'កម្រិតកាំរស្មី UV ខ្ពស់',
      tone: 'warn',
      impactEn: 'Strong sun can cause sunburn, eye strain, and faster fatigue during outdoor farm work.',
      impactKh: 'ពន្លឺថ្ងៃខ្លាំងងាយធ្វើឱ្យរលាកស្បែក ស្រវាំងភ្នែក និងអស់កម្លាំងលឿនពេលធ្វើការងារក្រៅ។',
      solutionEn: 'Wear a hat, long sleeves, and sunscreen, and limit direct sun from 10 AM–3 PM.',
      solutionKh: 'ពាក់មួក អាវដៃវែង និងកាត់បន្ថយការងារក្រោមថ្ងៃចន្លោះម៉ោង ១០ ព្រឹក–៣ រសៀល។',
    };
  }
  if (m.includes('PM') || m.includes('AQI') || m.includes('AIR')) {
    return {
      en: 'Air Quality Alert',
      kh: 'ការព្រមានគុណភាពខ្យល់',
      tone: 'warn',
      impactEn: 'May cause coughing and breathing discomfort, especially for children, seniors, and asthma patients.',
      impactKh: 'អាចធ្វើឱ្យរលាកបំពង់ក ក្អក ពិបាកដកដង្ហើម ជាពិសេសកុមារ មនុស្សចាស់ និងអ្នកជំងឺហឺត។',
      solutionEn: 'Wear an N95/KF94 mask outdoors, close windows, and avoid burning crop residue.',
      solutionKh: 'ពាក់ម៉ាស់ការពារធូលីពេលចេញក្រៅ បិទបង្អួចផ្ទះ និងជៀសវាងដុតកាកសំណល់កសិកម្ម។',
    };
  }
  if (m.includes('COASTAL') || m.includes('WAVE')) {
    return {
      en: 'Coastal Rough Sea',
      kh: 'រលកសមុទ្រធំតាមឆ្នេរ',
      tone: 'danger',
      impactEn: 'Hazardous for small fishing boats, island ferries, and beach swimmers.',
      impactKh: 'គ្រោះថ្នាក់សម្រាប់ទូកនេសាទខ្នាតតូច ការធ្វើដំណើរទៅកោះ និងអ្នកហែលទឹកតាមឆ្នេរ។',
      solutionEn: 'Delay small-boat trips and secure fishing gear at harbor.',
      solutionKh: 'ផ្អាកចេញទូកនេសាទតូចៗ និងចងទូក ឬឧបករណ៍នេសាទឱ្យបានរឹងមាំ។',
    };
  }
  if (m.includes('AGRI_IRRIGATE')) {
    return {
      en: 'Soil Dryness · Irrigate',
      kh: 'ដីស្ងួត · គួរស្រោចស្រព',
      tone: 'teal',
      impactEn: 'Crops face moisture stress and wilting if root-zone moisture drops further.',
      impactKh: 'ដំណាំងាយរងភាពតានតឹងខ្វះទឹក ស្វិតស្លឹក និងអាចថយចុះទិន្នផល។',
      solutionEn: 'Irrigate early morning or evening and mulch roots to retain moisture.',
      solutionKh: 'ស្រោចទឹកនៅព្រឹកព្រលឹម ឬពេលល្ងាច និងគ្របគល់ដំណាំរក្សាសំណើមដី។',
    };
  }
  if (m.includes('AGRI_SPRAY')) {
    return {
      en: 'Do-Not-Spray Window',
      kh: 'មិនគួរបាញ់ថ្នាំថ្ងៃនេះ',
      tone: 'warn',
      impactEn: 'Wind drift or rain wash-off reduces effectiveness and increases exposure risk.',
      impactKh: 'ថ្នាំ ឬជីអាចហើររសាត់ប៉ះពាល់សុខភាព និងត្រូវទឹកភ្លៀងលាងជម្រះចោល។',
      solutionEn: 'Wait for a calmer 3-hour window in Crop Prediction before spraying.',
      solutionKh: 'រង់ចាំម៉ោងខ្យល់ស្ងប់ក្នុងទំព័រព្យាករណ៍ដំណាំមុននឹងបាញ់ថ្នាំ។',
    };
  }
  if (m.includes('AGRI_DRYING')) {
    return {
      en: 'Sun-Drying Risk',
      kh: 'ហានិភ័យហាលកសិផល',
      tone: 'warn',
      impactEn: 'Outdoor drying grain or produce risks getting wet and losing quality.',
      impactKh: 'ស្រូវ ឬកសិផលហាលក្រៅផ្ទះអាចសើមវិញ ឡើងផ្សិត និងធ្លាក់គុណភាព។',
      solutionEn: 'Keep tarps ready or postpone outdoor drying until a sunny dry window.',
      solutionKh: 'ត្រៀមតង់គ្របឱ្យរួចរាល់ ឬផ្អាកហាលក្រៅផ្ទះមួយថ្ងៃ។',
    };
  }
  return {
    en: 'Weather Alert',
    kh: 'ការព្រមានអាកាសធាតុ',
    tone: 'teal',
    impactEn: 'May affect daily travel safety and outdoor farming activities.',
    impactKh: 'អាចប៉ះពាល់ដល់សុវត្ថិភាពធ្វើដំណើរ និងការងារកសិកម្មប្រចាំថ្ងៃ។',
    solutionEn: 'Check live updates and take sensible precautions for yourself and crops.',
    solutionKh: 'តាមដានអាកាសធាតុផ្ទាល់ និងអនុវត្តវិធានការការពារសុវត្ថិភាពជាមុន។',
  };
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
 * (What's happening, Potential impact on people & crops, What to do).
 */
export function NotificationBell({ overDark = false }: NotificationBellProps) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const { t, lang } = useLanguage();
  const { session, communeCode } = useAppState();
  const { status, commune } = useWeather();

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Category>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [readIds, setReadIds] = useState<Set<string>>(() => loadReadIds());
  const [apiAlerts, setApiAlerts] = useState<ApiWeatherAlert[]>([]);
  const [apiLogs, setApiLogs] = useState<ApiNotificationLog[]>([]);
  const [apiSubs, setApiSubs] = useState<ApiSubscription[]>([]);
  const [loading, setLoading] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);

  const fetchLiveNotifications = useCallback(async () => {
    const headers: Record<string, string> = {};
    if (session?.token) headers.Authorization = `Bearer ${session.token}`;

    setLoading(true);
    try {
      const alertsPromise = fetch(
        `${env.apiUrl}/alerts?code=${encodeURIComponent(communeCode)}`,
        { headers, cache: 'no-store', signal: AbortSignal.timeout(8000) },
      )
        .then((r) => (r.ok ? (r.json() as Promise<ApiWeatherAlert[]>) : []))
        .catch(() => [] as ApiWeatherAlert[]);

      const logsPromise = fetch(`${env.apiUrl}/notifications/logs`, {
        headers,
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      })
        .then((r) => (r.ok ? (r.json() as Promise<ApiNotificationLog[]>) : []))
        .catch(() => [] as ApiNotificationLog[]);

      const subsPromise = session?.token
        ? fetch(`${env.apiUrl}/notifications/subscriptions`, {
            headers,
            cache: 'no-store',
            signal: AbortSignal.timeout(8000),
          })
            .then((r) => (r.ok ? (r.json() as Promise<ApiSubscription[]>) : []))
            .catch(() => [] as ApiSubscription[])
        : Promise.resolve([] as ApiSubscription[]);

      const [alertsData, logsData, subsData] = await Promise.all([alertsPromise, logsPromise, subsPromise]);
      setApiAlerts(Array.isArray(alertsData) ? alertsData : []);
      setApiLogs(Array.isArray(logsData) ? logsData : []);
      setApiSubs(Array.isArray(subsData) ? subsData : []);
    } finally {
      setLoading(false);
    }
  }, [communeCode, session?.token]);

  useEffect(() => {
    void fetchLiveNotifications();
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchLiveNotifications();
      }
    }, 60_000);
    return () => window.clearInterval(id);
  }, [fetchLiveNotifications]);

  useEffect(() => {
    if (open) void fetchLiveNotifications();
  }, [open, fetchLiveNotifications]);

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

  // Merge structured backend alerts + live commune warnings + Telegram/Email delivery logs
  const items = useMemo<NotifItem[]>(() => {
    const list: NotifItem[] = [];
    const seenKeys = new Set<string>();

    // 1. Active backend weather alerts (/api/v1/alerts) with V14 3-part fields
    for (const a of apiAlerts) {
      if (!a.active) continue;
      const meta = metricMeta(a.metric);
      const id = `alert:${a.id}`;
      seenKeys.add(id);
      const sevUpper = a.severity?.toUpperCase() ?? '';
      list.push({
        id,
        category: 'weather',
        tone: sevUpper === 'EXTREME' || sevUpper === 'HIGH' || sevUpper === 'RED' ? 'danger' : meta.tone,
        titleEn: meta.en,
        titleKh: meta.kh,
        happeningEn: a.happeningEn?.trim() || a.messageEn,
        happeningKh: a.happeningKh?.trim() || a.messageKh,
        impactEn: a.impactEn?.trim() || meta.impactEn,
        impactKh: a.impactKh?.trim() || meta.impactKh,
        solutionEn: a.solutionEn?.trim() || meta.solutionEn,
        solutionKh: a.solutionKh?.trim() || meta.solutionKh,
        aiAnalyzed: Boolean(a.aiAnalyzed),
        timestamp: a.triggeredAt,
        href: a.metric?.startsWith('AGRI_') ? '/crop-prediction' : '/advice',
      });
    }

    // 2. Live client-side weather warnings for the selected commune
    if (status.kind === 'warning' && status.alerts.length > 0 && list.length === 0) {
      const placeEn = commune?.en ?? communeCode;
      const placeKh = commune?.kh ?? communeCode;
      const todayIso = new Date().toISOString();
      const tEn = makeT('en');
      const tKh = makeT('kh');
      for (const w of status.alerts.slice(0, 3)) {
        const meta = metricMeta(w.type);
        const id = `live:${communeCode}:${w.type}:${w.day}:${w.level}`;
        if (seenKeys.has(id)) continue;
        seenKeys.add(id);
        list.push({
          id,
          category: 'weather',
          tone: w.level === 'red' || w.level === 'orange' ? 'danger' : 'warn',
          titleEn: `${meta.en} · ${placeEn}`,
          titleKh: `${meta.kh} · ${placeKh}`,
          happeningEn: alertText(w, tEn),
          happeningKh: alertText(w, tKh),
          impactEn: meta.impactEn,
          impactKh: meta.impactKh,
          solutionEn: meta.solutionEn,
          solutionKh: meta.solutionKh,
          aiAnalyzed: false,
          timestamp: todayIso,
          href: '/advice',
        });
      }
    }

    // 3. Real Telegram & Email delivery logs (/api/v1/notifications/logs)
    for (const log of apiLogs.slice(0, 12)) {
      const ch = log.channel?.toUpperCase() === 'TELEGRAM' ? 'TELEGRAM' : 'EMAIL';
      const sent = log.status?.toUpperCase() === 'SENT';
      const failed = log.status?.toUpperCase() === 'FAILED';
      list.push({
        id: `log:${log.id}`,
        category: 'system',
        tone: failed ? 'danger' : ch === 'TELEGRAM' ? 'telegram' : 'emerald',
        titleEn:
          ch === 'TELEGRAM'
            ? sent
              ? 'Telegram alert sent'
              : 'Telegram alert update'
            : sent
              ? 'Email alert sent'
              : 'Email alert update',
        titleKh:
          ch === 'TELEGRAM'
            ? sent
              ? 'បានផ្ញើការព្រមានតាម Telegram'
              : 'បច្ចុប្បន្នភាពការផ្ញើ Telegram'
            : sent
              ? 'បានផ្ញើការព្រមានតាម Email'
              : 'បច្ចុប្បន្នភាពការផ្ញើ Email',
        happeningEn: log.message,
        happeningKh: log.message,
        timestamp: log.sentAt,
        channel: ch,
        href: '/sign-in',
      });
    }

    return list.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
  }, [apiAlerts, apiLogs, commune, communeCode, status]);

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
    () => (session ? apiSubs.filter((s) => s.userId === session.userId) : []),
    [apiSubs, session],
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
            className="fixed inset-x-3 top-[72px] z-50 flex max-h-[calc(100svh-96px)] flex-col overflow-hidden rounded-3xl border border-hair bg-surface text-fg shadow-[0_18px_48px_-14px_rgb(16_34_44/0.28)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[420px]"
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
                      {t.L('No notifications yet', 'មិនទាន់មានការជូនដំណឹងថ្មីទេ')}
                    </p>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-fg2">
                      {tab === 'system'
                        ? t.L(
                            'Telegram and Email alert delivery updates will appear here.',
                            'បច្ចុប្បន្នភាពការផ្ញើការព្រមានតាម Telegram និង Email នឹងបង្ហាញនៅទីនេះ។',
                          )
                        : t.L(
                            'Heavy rain, flood, heatwave, UV, coastal wave, and crop alerts will appear here.',
                            'ការព្រមានភ្លៀងខ្លាំង ទឹកជំនន់ រលកកម្ដៅ UV រលកសមុទ្រ និងដំណាំ នឹងបង្ហាញនៅទីនេះ។',
                          )}
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {filteredItems.map((item) => {
                      const unread = !readIds.has(item.id);
                      const title = lang === 'kh' ? item.titleKh : item.titleEn;
                      const happening = lang === 'kh' ? item.happeningKh : item.happeningEn;
                      const impact = lang === 'kh' ? item.impactKh : item.impactEn;
                      const solution = lang === 'kh' ? item.solutionKh : item.solutionEn;
                      const hasDetails = Boolean(impact || solution);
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
                                  <span className="truncate text-[13.5px] font-semibold leading-relaxed text-fg">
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
