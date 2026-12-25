'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { IconOpen, IconShield } from '@/components/ui/Icons';
import { LoadingLines, SolidCard } from '@/components/ui/SolidCard';
import { env } from '@/config/env';
import { useProvinces } from '@/hooks/useWeatherData';
import { useAppState } from '@/providers/AppStateProvider';
import { useLanguage } from '@/providers/LanguageProvider';
import { AdminAccounts } from './AdminAccounts';
import { AdminCropNumbers } from './AdminCropNumbers';
import { AdminPageReader, waitsForAi } from './AdminPageReader';

interface SystemStatus {
  timestamp: string;
  provincesCount: number;
  districtsCount: number;
  communesCount: number;
  villagesCount: number;
  weatherSnapshotsCount: number;
  aqiSnapshotsCount: number;
  uvSnapshotsCount: number;
  forecastSnapshotsCount: number;
  activeSseSubscribers: number;
  circuitBreakers: Record<string, string>;
}

interface KnowledgeDoc {
  id: number;
  title: string;
  fileName: string;
  category: string;
  cropCode: string | null;
  fileSizeBytes: number;
  pageCount: number;
  chunkCount: number;
  status: string;
  aiNote: string | null;
  /** Pages that the AI has looked at. */
  aiPagesRead: number;
  uploadedAt: string;
}

interface NotifLog {
  id: number;
  channel: string;
  target: string;
  subject: string;
  status: string;
  sentAt?: string;
  createdAt?: string;
}

interface AlertRule {
  id: number;
  userId: number | null;
  locationCode: string;
  metric: string;
  threshold: number;
  severity: string;
  active: boolean;
}

export function AdminPage() {
  const { t } = useLanguage();
  const { session } = useAppState();
  const provinces = useProvinces();
  const provinceList = provinces.data?.data ?? [];

  const provinceName = (code: string) => {
    const place = places[code];
    if (place) return t.L(place.nameEn, place.nameKh);
    const p = provinceList.find((item) => item.code === code.slice(0, 2));
    return p ? t.pick(p) : `${t.L('Code', 'កូដ')} ${code}`;
  };

  const metricLabel = (metric: string, threshold: number) => {
    switch (metric) {
      case 'TEMP_C':
        return `${t.L('Temperature', 'សីតុណ្ហភាព')} ≥ ${t.num(threshold, 1)}°C`;
      case 'PRECIP_MM':
        return `${t.L('Rainfall', 'ទឹកភ្លៀង')} ≥ ${t.num(threshold, 1)} ${t.unit.mm}`;
      case 'WIND_KPH':
        return `${t.L('Wind speed', 'ល្បឿនខ្យល់')} ≥ ${t.num(threshold, 0)} ${t.unit.kmh}`;
      case 'PM25':
        return `PM2.5 ≥ ${t.num(threshold, 1)} µg/m³`;
      case 'UV':
        return `UV ≥ ${t.num(threshold, 1)}`;
      default:
        return `${metric} ≥ ${threshold}`;
    }
  };

  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [docs, setDocs] = useState<KnowledgeDoc[]>([]);
  const [logs, setLogs] = useState<NotifLog[]>([]);
  const [rules, setRules] = useState<AlertRule[]>([]);
  /** Places where this account gets Telegram or email. A rule only sends when it is made for one of them. */
  const [connected, setConnected] = useState<string[]>([]);
  const [places, setPlaces] = useState<Record<string, { nameEn: string; nameKh: string }>>({});
  const [docSearch, setDocSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const authHeaders = useCallback(() => {
    const h: Record<string, string> = { Accept: 'application/json' };
    if (session?.token) h.Authorization = `Bearer ${session.token}`;
    return h;
  }, [session?.token]);

  const loadAll = useCallback(async () => {
    if (!session?.token || session.role !== 'ROLE_ADMIN') return;
    setLoading(true);
    try {
      const [sRes, dRes, lRes, rRes, cRes] = await Promise.all([
        fetch(`${env.apiUrl}/admin/status`, { headers: authHeaders(), cache: 'no-store' }),
        fetch(`${env.apiUrl}/ai/documents`, { headers: authHeaders(), cache: 'no-store' }),
        fetch(`${env.apiUrl}/notifications/logs`, { headers: authHeaders(), cache: 'no-store' }),
        fetch(`${env.apiUrl}/alerts/rules`, { headers: authHeaders(), cache: 'no-store' }),
        fetch(`${env.apiUrl}/notifications/subscriptions`, { headers: authHeaders(), cache: 'no-store' }),
      ]);
      if (sRes.status === 403 || sRes.status === 401) {
        setBanner({
          kind: 'err',
          text: t.L(
            'Admin role (ROLE_ADMIN) is required to access this dashboard.',
            'ត្រូវការសិទ្ធិអ្នកគ្រប់គ្រង (ROLE_ADMIN) ដើម្បីចូលផ្ទាំងគ្រប់គ្រងនេះ។',
          ),
        });
        return;
      }
      if (sRes.ok) setStatus((await sRes.json()) as SystemStatus);
      if (dRes.ok) setDocs((await dRes.json()) as KnowledgeDoc[]);
      if (lRes.ok) setLogs((await lRes.json()) as NotifLog[]);
      const ruleRows = rRes.ok ? ((await rRes.json()) as AlertRule[]) : [];
      if (rRes.ok) setRules(ruleRows);
      // An administrator receives everybody's connections here.
      const mine = cRes.ok
        ? ((await cRes.json()) as { userId: number | null; locationCode: string }[]).filter((s) => s.userId === session.userId).map((s) => s.locationCode)
        : [];
      if (cRes.ok) setConnected([...new Set(mine)]);
      const codes = [...new Set([...mine, ...ruleRows.map((r) => r.locationCode)])].filter((c) => c.length > 2);
      const names = await Promise.all(codes.map(async (c) => {
        const res = await fetch(`${env.apiUrl}/locations/${encodeURIComponent(c)}`).catch(() => null);
        return res?.ok ? ([c, (await res.json()) as { nameEn: string; nameKh: string }] as const) : null;
      }));
      setPlaces(Object.fromEntries(names.filter((n) => n !== null)));
    } catch {
      setBanner({ kind: 'err', text: t.L("Couldn't load system stats — try again", 'មិនអាចផ្ទុកស្ថិតិប្រព័ន្ធបានទេ — សូមសាកម្ដងទៀត') });
    } finally {
      setLoading(false);
    }
  }, [session?.token, session?.role, session?.userId, authHeaders, t]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function triggerPost(label: string, path: string) {
    if (!session?.token) return;
    setActionBusy(label);
    setBanner(null);
    try {
      const res = await fetch(`${env.apiUrl}${path}`, {
        method: 'POST',
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setBanner({ kind: 'ok', text: `${label}: OK` });
      void loadAll();
    } catch (err) {
      setBanner({ kind: 'err', text: `${label} failed (${err instanceof Error ? err.message : 'error'})` });
    } finally {
      setActionBusy(null);
    }
  }

  async function handleUploadPdf(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!session?.token) return;
    const formEl = e.currentTarget;
    const fd = new FormData(formEl);
    setActionBusy('upload');
    setBanner(null);
    try {
      const res = await fetch(`${env.apiUrl}/ai/documents`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.token}` },
        body: fd,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      formEl.reset();
      setBanner({ kind: 'ok', text: t.L('PDF uploaded & indexed into pgvector', 'បានផ្ទុកឡើង និងដាក់ចូល pgvector រួចរាល់') });
      void loadAll();
    } catch (err) {
      setBanner({ kind: 'err', text: `Upload failed (${err instanceof Error ? err.message : 'error'})` });
    } finally {
      setActionBusy(null);
    }
  }

  async function handleDeleteDoc(id: number) {
    if (!session?.token) return;
    setActionBusy(`del-${id}`);
    try {
      const res = await fetch(`${env.apiUrl}/ai/documents/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.ok) setDocs((prev) => prev.filter((d) => d.id !== id));
    } finally {
      setActionBusy(null);
    }
  }

  async function handleAddRule(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!session?.token) return;
    const fd = new FormData(e.currentTarget);
    const threshold = Number(fd.get('threshold'));
    const locationCode = String(fd.get('locationCode') ?? '').trim();
    if (!Number.isFinite(threshold) || !locationCode) return;
    setActionBusy('add-rule');
    setBanner(null);
    try {
      const res = await fetch(`${env.apiUrl}/alerts/rules`, {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationCode,
          metric: String(fd.get('metric') ?? 'TEMP_C'),
          threshold,
          severity: String(fd.get('severity') ?? 'HIGH'),
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setBanner({ kind: 'ok', text: connected.includes(locationCode)
        ? t.L('Rule added. It sends to your connected Telegram or email.', 'បានបន្ថែមច្បាប់។ វាផ្ញើទៅ Telegram ឬអ៊ីមែលដែលអ្នកបានភ្ជាប់។')
        : t.L('Rule added. It shows on the website only.', 'បានបន្ថែមច្បាប់។ វាបង្ហាញតែលើគេហទំព័រប៉ុណ្ណោះ។') });
      void loadAll();
    } catch (err) {
      setBanner({ kind: 'err', text: `Failed (${err instanceof Error ? err.message : 'error'})` });
    } finally {
      setActionBusy(null);
    }
  }

  /** Checks the rules now instead of waiting for the next weather update. */
  async function evaluateRules() {
    if (!session?.token) return;
    setActionBusy('evaluate');
    setBanner(null);
    try {
      const res = await fetch(`${env.apiUrl}/alerts/evaluate`, { method: 'POST', headers: authHeaders() });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const own = new Set(rules.filter((r) => r.userId === session.userId).map((r) => r.id));
      const mine = ((await res.json()) as { ruleId: number | null }[]).filter((a) => a.ruleId !== null && own.has(a.ruleId)).length;
      setBanner({
        kind: 'ok',
        text: mine
          ? t.L(
              `${mine} new alert(s) for you. A message to a connected place should arrive within a minute, except from 22:00 to 06:00.`,
              `មានការព្រមានថ្មី ${t.digits(mine)} សម្រាប់អ្នក។ សារសម្រាប់ទីតាំងដែលបានភ្ជាប់គួរមកដល់ក្នុងមួយនាទី លើកលែងពីម៉ោង ២២:០០ ដល់ ០៦:០០។`,
            )
          : t.L(
              'No new alert for you. The value is below your limit, there is no fresh data, or you were already alerted in the last 3 hours.',
              'គ្មានការព្រមានថ្មីសម្រាប់អ្នកទេ។ តម្លៃទាបជាងកម្រិតរបស់អ្នក គ្មានទិន្នន័យថ្មី ឬអ្នកបានទទួលការព្រមានរួចហើយក្នុង ៣ ម៉ោងចុងក្រោយ។',
            ),
      });
      void loadAll();
    } catch {
      setBanner({ kind: 'err', text: t.L('Could not check the rules. Try again shortly.', 'មិនអាចពិនិត្យច្បាប់បានទេ។ សូមសាកម្ដងទៀតបន្តិចក្រោយ។') });
    } finally {
      setActionBusy(null);
    }
  }

  async function handleDeleteRule(id: number) {
    if (!session?.token) return;
    setActionBusy(`del-rule-${id}`);
    try {
      const res = await fetch(`${env.apiUrl}/alerts/rules/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.ok) setRules((prev) => prev.filter((r) => r.id !== id));
    } finally {
      setActionBusy(null);
    }
  }

  async function handleTestNotif(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!session?.token) return;
    const fd = new FormData(e.currentTarget);
    const channel = String(fd.get('channel') ?? 'TELEGRAM');
    const target = String(fd.get('target') ?? '').trim();
    const message = String(fd.get('message') ?? '').trim();
    if (!target) return;
    setActionBusy('test-notif');
    setBanner(null);
    try {
      const res = await fetch(
        `${env.apiUrl}/notifications/test?channel=${encodeURIComponent(channel)}&target=${encodeURIComponent(target)}&message=${encodeURIComponent(message)}`,
        { method: 'POST', headers: authHeaders() },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const result = ((await res.json()) as { status: string }).status;
      setBanner(result === 'SENT'
        ? { kind: 'ok', text: t.L('The test was handed over. Check your phone or inbox, and Spam.', 'សារសាកល្បងត្រូវបានប្រគល់ឱ្យសេវាផ្ញើ។ សូមពិនិត្យទូរស័ព្ទ ឬប្រអប់សារ និង Spam។') }
        : { kind: 'err', text: result === 'SKIPPED'
          ? t.L('Not sent: this channel is switched off or its settings are missing.', 'មិនបានផ្ញើ៖ ប៉ុស្តិ៍នេះត្រូវបានបិទ ឬខ្វះការកំណត់។')
          : result === 'UNKNOWN'
            ? t.L('No clear answer. Check whether the message arrived before you send it again.', 'គ្មានចម្លើយច្បាស់លាស់។ សូមពិនិត្យថាសារបានមកដល់ឬទេ មុនផ្ញើម្ដងទៀត។')
            : t.L('Not sent: the service refused it. Check the address or chat ID, and the bot token or mail password.', 'មិនបានផ្ញើ៖ សេវាបានបដិសេធ។ សូមពិនិត្យអាសយដ្ឋាន ឬ chat ID និង bot token ឬពាក្យសម្ងាត់អ៊ីមែល។') });
      void loadAll();
    } catch (err) {
      setBanner({ kind: 'err', text: `Failed (${err instanceof Error ? err.message : 'error'})` });
    } finally {
      setActionBusy(null);
    }
  }

  if (!session) {
    return (
      <>
        <PageHeader title={t.L('Admin Console', 'ផ្ទាំងគ្រប់គ្រង Admin')}>
          {t.L('System health, PDF knowledge base, and live sync triggers.', 'ស្ថានភាពប្រព័ន្ធ ឯកសារ PDF និងការធ្វើបច្ចុប្បន្នភាពផ្ទាល់។')}
        </PageHeader>
        <div className="glass-card mx-auto max-w-lg rounded-[26px] p-6 text-center">
          <IconShield size={36} className="mx-auto text-accent" />
          <p className="mt-3 text-[15px] text-fg2">
            {t.L('Sign in with an Admin account to manage the platform.', 'សូមចូលគណនី Admin ដើម្បីគ្រប់គ្រងប្រព័ន្ធ។')}
          </p>
          <Link
            href="/sign-in"
            className="v2-press mt-4 inline-flex min-h-11 items-center rounded-xl bg-accent px-6 text-[14.5px] font-semibold text-on-accent"
          >
            {t.L('Sign in', 'ចូលគណនី')}
          </Link>
        </div>
      </>
    );
  }

  const isAdmin = session?.role === 'ROLE_ADMIN';

  if (!isAdmin) {
    return (
      <>
        <PageHeader title={t.L('Admin Console', 'ផ្ទាំងគ្រប់គ្រង Admin')}>
          {t.L('Restricted to platform administrators.', 'សម្រាប់តែអ្នកគ្រប់គ្រងប្រព័ន្ធប៉ុណ្ណោះ។')}
        </PageHeader>
        <section className="glass-card mx-auto max-w-lg rounded-[26px] p-8 text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-accent/15 text-accent">
            <IconShield size={28} />
          </div>
          <h2 className="mt-4 text-[20px] font-bold text-fg">
            {t.L('Administrator access required', 'ត្រូវការសិទ្ធិអ្នកគ្រប់គ្រង')}
          </h2>
          <p className="mt-2 text-[14.5px] leading-relaxed text-fg2">
            {t.L(
              'This dashboard is only visible to accounts with the ROLE_ADMIN permission.',
              'ផ្ទាំងគ្រប់គ្រងនេះអាចចូលមើលបានតែគណនីដែលមានសិទ្ធិ ROLE_ADMIN ប៉ុណ្ណោះ។',
            )}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <Link
              href="/"
              className="v2-press inline-flex min-h-11 items-center rounded-xl bg-accent px-5 text-[14px] font-semibold text-on-accent"
            >
              ← {t.L('Back to Home', 'ត្រឡប់ទៅទំព័រដើម')}
            </Link>
            {!session && (
              <Link
                href="/sign-in"
                className="v2-press inline-flex min-h-11 items-center rounded-xl bg-well px-5 text-[14px] font-semibold text-fg hover:bg-fg/10"
              >
                {t.L('Sign in', 'ចូលគណនី')}
              </Link>
            )}
          </div>
        </section>
      </>
    );
  }

  const filteredDocs = docs
    .filter((d) => !waitsForAi(d) && (!docSearch.trim() || d.title.toLowerCase().includes(docSearch.trim().toLowerCase())))
    .slice(0, 25);
  const waitingDocs = docs.filter(waitsForAi);

  return (
    <>
      <PageHeader title={t.L('Admin Console', 'ផ្ទាំងគ្រប់គ្រង Admin')}>
        {t.L('Live Kubernetes system status, pgvector PDF knowledge base & alerts.', 'ស្ថានភាពប្រព័ន្ធផ្ទាល់ ឃ្លាំងឯកសារ PDF និងការព្រមាន។')}
      </PageHeader>

      <div className="space-y-5">
        {banner && (
          <p
            role="status"
            className="rounded-2xl px-4 py-3 text-[14px] font-semibold"
            style={{
              background: banner.kind === 'ok' ? 'var(--lvb-green)' : 'var(--lvb-red)',
              color: banner.kind === 'ok' ? 'var(--lvc-green)' : 'var(--lvc-red)',
            }}
          >
            {banner.text}
          </p>
        )}

        {/* System Metrics & Sync Controls */}
        <SolidCard
          title={t.L('System Status & Live Sync', 'ស្ថានភាពប្រព័ន្ធ និងសមកាលកម្ម')}
          note={
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={actionBusy !== null}
                onClick={() => void triggerPost('Weather Refresh', '/admin/weather/refresh')}
                className="v2-press rounded-xl bg-accent px-3 py-1.5 text-[12.5px] font-semibold text-on-accent disabled:opacity-50"
              >
                {actionBusy === 'Weather Refresh' ? '…' : t.L('Refresh Weather', 'ផ្ទុកអាកាសធាតុថ្មី')}
              </button>
              <button
                type="button"
                disabled={actionBusy !== null}
                onClick={() => void triggerPost('MinIO PDF Sync', '/ai/documents/sync-minio')}
                className="v2-press rounded-xl bg-well px-3 py-1.5 text-[12.5px] font-semibold text-fg hover:bg-fg/10 disabled:opacity-50"
              >
                {actionBusy === 'MinIO PDF Sync' ? '…' : t.L('Sync MinIO PDFs', 'សមកាលកម្ម PDF')}
              </button>
            </div>
          }
        >
          {loading && !status ? (
            <LoadingLines lines={2} height={48} label="Loading status…" />
          ) : status ? (
            <div className="space-y-4">
              <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                <Stat label={t.L('Provinces', 'ខេត្ត')} value={t.digits(status.provincesCount)} />
                <Stat label={t.L('Communes', 'ឃុំ/សង្កាត់')} value={t.digits(status.communesCount)} />
                <Stat label={t.L('Weather Snaps', 'ទិន្នន័យអាកាសធាតុ')} value={t.digits(status.weatherSnapshotsCount)} />
                <Stat label={t.L('Forecasts', 'ការព្យាករណ៍')} value={t.digits(status.forecastSnapshotsCount)} />
                <Stat label={t.L('Indexed PDFs', 'ឯកសារ PDF')} value={t.digits(docs.length)} />
                <Stat label={t.L('Live SSE Users', 'អ្នកប្រើ SSE ផ្ទាល់')} value={t.digits(status.activeSseSubscribers)} />
              </dl>

              {status.circuitBreakers && (
                <div className="flex flex-wrap items-center gap-2 border-t border-hair pt-3 text-[12.5px]">
                  <span className="font-semibold text-fg2">{t.L('Circuit Breakers:', 'ស្ថានភាព API៖')}</span>
                  {Object.entries(status.circuitBreakers).map(([name, state]) => (
                    <span
                      key={name}
                      className="rounded-full px-2.5 py-0.5 font-semibold"
                      style={{
                        background: state === 'CLOSED' ? 'var(--lvb-green)' : 'var(--lvb-red)',
                        color: state === 'CLOSED' ? 'var(--lvc-green)' : 'var(--lvc-red)',
                      }}
                    >
                      {name}: {state}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </SolidCard>

        <AdminAccounts token={session.token} />

        <AdminCropNumbers token={session.token} />

        {/* Upload PDF + Send Test Notification */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <SolidCard title={t.L('Upload PDF to pgvector Knowledge Base', 'ផ្ទុកឯកសារ PDF ចូល pgvector')}>
            <form onSubmit={handleUploadPdf} className="grid grid-cols-1 gap-3">
              <input
                name="file"
                type="file"
                accept="application/pdf"
                required
                className="rounded-xl border border-hair bg-well p-2.5 text-[14px] text-fg"
              />
              <input
                name="title"
                placeholder={t.L('Document title (optional)', 'ចំណងជើងឯកសារ (មិនបាច់ក៏បាន)')}
                className="min-h-11 rounded-xl border border-hair bg-well px-3.5 text-[14px] text-fg"
              />
              <div className="grid grid-cols-2 gap-2">
                <GlassSelect
                  name="category"
                  defaultValue="AGRICULTURE"
                  ariaLabel="Category"
                  options={[
                    { value: 'AGRICULTURE', label: 'AGRICULTURE' },
                    { value: 'WEATHER', label: 'WEATHER' },
                    { value: 'CLIMATE', label: 'CLIMATE' },
                  ]}
                />
                <GlassSelect
                  name="cropCode"
                  defaultValue=""
                  ariaLabel="Crop"
                  options={[
                    { value: '', label: t.L('All crops', 'គ្រប់ដំណាំ') },
                    { value: 'RICE_WET', label: 'RICE_WET' },
                    { value: 'RICE_DRY', label: 'RICE_DRY' },
                    { value: 'PEPPER', label: 'PEPPER' },
                    { value: 'CASSAVA', label: 'CASSAVA' },
                    { value: 'CORN', label: 'CORN' },
                    { value: 'VEGETABLES', label: 'VEGETABLES' },
                  ]}
                />
              </div>
              <button
                type="submit"
                disabled={actionBusy !== null}
                className="v2-press min-h-11 rounded-xl bg-accent text-[14.5px] font-semibold text-on-accent disabled:opacity-50"
              >
                {actionBusy === 'upload' ? t.L('Indexing PDF…', 'កំពុងដាក់ចូលប្រព័ន្ធ…') : t.L('Upload & Index PDF', 'ផ្ទុកឡើង និងដាក់ចូល AI')}
              </button>
            </form>
          </SolidCard>

          <SolidCard title={t.L('Send Test Alert (Telegram / Email)', 'ផ្ញើសារព្រមានសាកល្បង')}>
            <form onSubmit={handleTestNotif} className="grid grid-cols-1 gap-3">
              <GlassSelect
                name="channel"
                defaultValue="TELEGRAM"
                ariaLabel="Channel"
                options={[
                  { value: 'TELEGRAM', label: 'Telegram' },
                  { value: 'EMAIL', label: 'Email' },
                ]}
              />
              <input
                name="target"
                required
                placeholder={t.L('Telegram Chat ID or Email', 'Telegram Chat ID ឬ អ៊ីមែល')}
                className="min-h-11 rounded-xl border border-hair bg-well px-3.5 text-[14px] text-fg"
              />
              <input
                name="message"
                defaultValue="Test alert from Cambodia Weather & Agri-AI Platform"
                className="min-h-11 rounded-xl border border-hair bg-well px-3.5 text-[14px] text-fg"
              />
              <button
                type="submit"
                disabled={actionBusy !== null}
                className="v2-press min-h-11 rounded-xl bg-fg text-[14.5px] font-semibold text-page disabled:opacity-50"
              >
                {actionBusy === 'test-notif' ? t.L('Sending…', 'កំពុងផ្ញើ…') : t.L('Send Test Alert', 'ផ្ញើសារសាកល្បង')}
              </button>
            </form>
          </SolidCard>
        </div>

        {/* Global Automatic Alert Threshold Rules (Admin-managed) */}
        <SolidCard
          title={t.L('Alert rules', 'ច្បាប់ព្រមាន')}
          note={
            <button
              type="button"
              disabled={actionBusy !== null}
              onClick={() => void evaluateRules()}
              className="v2-press rounded-xl bg-well px-3 py-1.5 text-[12.5px] font-semibold text-fg hover:bg-fg/10 disabled:opacity-50"
            >
              {actionBusy === 'evaluate' ? '…' : t.L('Evaluate Now', 'ពិនិត្យឥឡូវ')}
            </button>
          }
        >
          <p className="mb-3 text-[13.5px] leading-relaxed text-fg2">
            {t.L('A rule alerts only the account that made it. Telegram and email are sent only for a place you connected.', 'ច្បាប់មួយព្រមានតែគណនីដែលបានបង្កើតវា។ Telegram និងអ៊ីមែលត្រូវបានផ្ញើតែសម្រាប់ទីតាំងដែលអ្នកបានភ្ជាប់។')}
            {!connected.length && (
              <>{' '}<Link href="/sign-in" className="text-accent hover:underline">{t.L('Connect Telegram or email first.', 'សូមភ្ជាប់ Telegram ឬអ៊ីមែលជាមុនសិន។')}</Link></>
            )}
          </p>
          <form onSubmit={handleAddRule} className="mb-4 grid gap-2.5 sm:grid-cols-5">
            <GlassSelect
              key={`${connected.join()}|${provinceList.length}`}
              name="locationCode"
              ariaLabel={t.L('Place', 'ទីតាំង')}
              options={[
                ...connected.map((c) => ({ value: c, label: provinceName(c) })),
                ...(provinceList.length ? provinceList : [{ code: '12', en: 'Phnom Penh', kh: 'រាជធានីភ្នំពេញ' }])
                  .filter((p) => !connected.includes(p.code))
                  .map((p) => ({ value: p.code, label: `${t.pick(p)} (${t.L('website only', 'តែលើគេហទំព័រ')})` })),
              ]}
            />
            <GlassSelect
              name="metric"
              defaultValue="TEMP_C"
              ariaLabel="Metric"
              options={[
                { value: 'TEMP_C', label: t.L('Temperature (°C)', 'សីតុណ្ហភាព (°C)') },
                { value: 'PRECIP_MM', label: t.L('Rainfall (mm)', 'ទឹកភ្លៀង (ម.ម)') },
                { value: 'WIND_KPH', label: t.L('Wind speed (km/h)', 'ល្បឿនខ្យល់') },
                { value: 'PM25', label: 'PM2.5 (µg/m³)' },
                { value: 'UV', label: 'UV Index' },
              ]}
            />
            <input
              name="threshold"
              type="number"
              step="any"
              defaultValue="38"
              required
              placeholder={t.L('Threshold', 'កម្រិតព្រមាន')}
              className="min-h-11 rounded-xl border border-hair bg-well px-3 text-[14px] text-fg"
            />
            <GlassSelect
              name="severity"
              defaultValue="HIGH"
              ariaLabel="Severity"
              options={[
                { value: 'LOW', label: 'LOW' },
                { value: 'MEDIUM', label: 'MEDIUM' },
                { value: 'HIGH', label: 'HIGH' },
                { value: 'CRITICAL', label: 'CRITICAL' },
              ]}
            />
            <button
              type="submit"
              disabled={actionBusy !== null}
              className="v2-press min-h-11 rounded-xl bg-accent px-4 text-[14px] font-semibold text-on-accent disabled:opacity-50"
            >
              {t.L('+ Add Rule', '+ បន្ថែមច្បាប់')}
            </button>
          </form>

          <div className="space-y-1.5">
            {rules.length > 0 ? (
              rules.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-well px-3.5 py-2.5 text-[13.5px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-accent/15 px-2 py-0.5 text-[11.5px] font-bold text-accent">{r.severity}</span>
                    <span className="font-semibold text-fg">{metricLabel(r.metric, r.threshold)}</span>
                    <span className="rounded-full bg-surface/80 px-2.5 py-0.5 text-[12px] font-medium text-fg2">
                      {provinceName(r.locationCode)}
                    </span>
                    {r.userId !== session.userId && <span className="text-[12px] text-fg2">#{r.userId ?? '–'}</span>}
                  </div>
                  <button
                    type="button"
                    disabled={actionBusy === `del-rule-${r.id}`}
                    onClick={() => void handleDeleteRule(r.id)}
                    className="text-[12.5px] font-semibold text-fg2 hover:text-[var(--lvc-red)]"
                  >
                    {t.L('Delete', 'លុប')}
                  </button>
                </div>
              ))
            ) : (
              <p className="text-[13.5px] text-fg2">{t.L('No threshold rules configured.', 'មិនទាន់មានច្បាប់ព្រមានទេ។')}</p>
            )}
          </div>
        </SolidCard>

        {waitingDocs.length > 0 && <AdminPageReader token={session.token} docs={waitingDocs} onChange={() => void loadAll()} />}

        {/* Indexed PDFs List */}
        <SolidCard
          title={t.L(`Indexed Knowledge Base (${docs.length} PDFs)`, `ឃ្លាំងឯកសារ PDF (${t.digits(docs.length)})`)}
          note={
            <input
              value={docSearch}
              onChange={(e) => setDocSearch(e.target.value)}
              placeholder={t.L('Search PDF title…', 'ស្វែងរកឯកសារ…')}
              className="min-h-9 rounded-xl border border-hair bg-well px-3 text-[13px] text-fg"
            />
          }
        >
          <div className="divide-y divide-hair">
            {filteredDocs.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[13.5px]">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-fg">{d.title}</p>
                  <p className="text-[12px] text-fg2">
                    {d.category} {d.cropCode ? `· ${d.cropCode}` : ''} · {t.digits(d.pageCount)} {t.L('pages', 'ទំព័រ')} · {t.digits(d.chunkCount)} chunks{d.aiPagesRead > 0 && ` · ${t.L('read by AI', 'អានដោយ AI')}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`${env.apiUrl}/ai/sources/${d.id}/pdf`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="v2-press inline-flex items-center gap-1 rounded-lg bg-well px-2.5 py-1 text-[12px] font-semibold text-accent hover:bg-fg/10"
                  >
                    PDF <IconOpen size={13} />
                  </a>
                  <button
                    type="button"
                    disabled={actionBusy === `del-${d.id}`}
                    onClick={() => void handleDeleteDoc(d.id)}
                    className="rounded-lg px-2 py-1 text-[12px] font-semibold text-fg2 hover:text-[var(--lvc-red)]"
                  >
                    {t.L('Delete', 'លុប')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </SolidCard>

        {/* Recent Notification Delivery Logs */}
        {logs.length > 0 && (
          <SolidCard title={t.L('Recent Notification Delivery Logs', 'ប្រវត្តិការផ្ញើសារព្រមានចុងក្រោយ')}>
            <div className="divide-y divide-hair text-[13.5px]">
              {logs.slice(0, 10).map((l) => (
                <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span className="font-medium text-fg">
                    {l.channel} → {l.target}
                  </span>
                  <span className="rounded-full bg-well px-2.5 py-0.5 text-[12px] font-semibold text-fg2">
                    {l.status}
                  </span>
                </div>
              ))}
            </div>
          </SolidCard>
        )}
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-well px-3.5 py-3">
      <dt className="truncate text-[12px] text-fg2">{label}</dt>
      <dd className="mt-0.5 text-[20px] font-bold tabular-nums text-fg">{value}</dd>
    </div>
  );
}
