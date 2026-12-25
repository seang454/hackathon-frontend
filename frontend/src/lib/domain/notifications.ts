// Pure rules for the notification bell. The backend is the only source of a warning: nothing here can create
// one from a forecast, a drill or the browser clock. Tested with `npm test`.

export interface ApiWeatherAlert {
  id: number;
  locationCode: string;
  locationNameEn?: string | null;
  locationNameKh?: string | null;
  metric: string;
  alertType?: string | null;
  observedValue?: number | null;
  unit?: string | null;
  periodMinutes?: number | null;
  severity: string;
  happeningEn?: string | null;
  happeningKh?: string | null;
  impactEn?: string | null;
  impactKh?: string | null;
  solutionEn?: string | null;
  solutionKh?: string | null;
  aiAnalyzed?: boolean;
  explanationEn?: string | null;
  explanationKh?: string | null;
  provider?: string | null;
  evidenceKind?: string | null;
  evidenceScope?: string | null;
  observedAt?: string | null;
  validFrom?: string | null;
  validTo?: string | null;
  expiresAt?: string | null;
  lifecycle?: string | null;
  triggeredAt: string;
  active: boolean;
}

export interface ApiNotificationLog {
  id: number;
  channel: string;
  message: string;
  status: string;
  sentAt: string;
  eventType?: string | null;
  errorMessage?: string | null;
}

export interface Text {
  en: string;
  kh: string;
}

export interface NotifItem {
  id: string;
  category: 'weather' | 'system';
  tone: 'danger' | 'warn' | 'teal' | 'emerald' | 'telegram';
  title: Text;
  happening: Text;
  impact?: Text;
  solution?: Text;
  /** Written by AI and checked by the server. Always shown apart from the fixed text, with its own label. */
  explanation?: Text;
  severity?: Text;
  /** Value, time, source and coverage. Only alerts have these. */
  facts?: { label: Text; value: Text }[];
  /** The latest check could not confirm this alert. It is shown until it expires, never as an all-clear. */
  unconfirmed?: boolean;
  aiAnalyzed?: boolean;
  timestamp: string;
  channel?: 'TELEGRAM' | 'EMAIL';
  href: string;
}

export const DISCLAIMER =
  'ការព្រមានពិសោធន៍ មិនមែនការព្រមានផ្លូវការទេ · Experimental advisory, not an official warning. Follow MOWRAM / NCDM.';

/** Checked on 2026-12-24. The NCDM site is left out because it showed a suspended-hosting page. */
export const OFFICIAL_LINKS = [
  { label: 'MOWRAM', url: 'https://mowram.gov.kh' },
  { label: 'Cambodia Meteorology', url: 'https://www.cambodiameteo.com' },
  { label: 'MRC flood forecast', url: 'https://ffw.mrcmekong.org' },
] as const;

const TITLES: Record<string, Text> = {
  PRECIP_MM: { en: 'Heavy rain', kh: 'ភ្លៀងធ្លាក់ខ្លាំង' },
  GUST_KPH: { en: 'Strong wind gusts', kh: 'ខ្យល់កន្ត្រាក់ខ្លាំង' },
  WIND_KPH: { en: 'Wind speed', kh: 'ល្បឿនខ្យល់' },
  TEMP_C: { en: 'High temperature', kh: 'សីតុណ្ហភាពខ្ពស់' },
  UV: { en: 'Strong sunlight (UV)', kh: 'កាំរស្មី UV ខ្ពស់' },
  PM25: { en: 'PM2.5', kh: 'PM2.5' },
  FLOOD: { en: 'Possible high river flow', kh: 'លំហូរទន្លេអាចឡើងខ្ពស់' },
  COASTAL_WAVE: { en: 'High waves forecast', kh: 'ព្យាករណ៍រលកខ្ពស់' },
  AGRI_IRRIGATE: { en: 'Check if your crop needs water', kh: 'ពិនិត្យតម្រូវការទឹកដំណាំ' },
  AGRI_SPRAY: { en: 'Poor conditions for spraying', kh: 'មិនសូវសមស្របសម្រាប់បាញ់ថ្នាំ' },
  AGRI_DRYING: { en: 'Poor conditions for sun-drying', kh: 'មិនសូវសមស្របសម្រាប់ហាលកសិផល' },
  MORNING_BRIEFING: { en: 'Morning weather briefing', kh: 'សង្ខេបអាកាសធាតុពេលព្រឹក' },
};
const REMINDER: Text = { en: 'Your weather reminder', kh: 'ការរំលឹកអាកាសធាតុរបស់អ្នក' };

const SEVERITIES: Record<string, Text> = {
  INFO: { en: 'Information', kh: 'ព័ត៌មាន' },
  ADVISORY: { en: 'Advisory', kh: 'ការណែនាំ' },
  MODERATE: { en: 'Moderate', kh: 'មធ្យម' },
  HIGH: { en: 'High', kh: 'ខ្ពស់' },
  EXTREME: { en: 'Extreme', kh: 'ខ្លាំងបំផុត' },
};

const SCOPES: Record<string, Text> = {
  PROVINCE: { en: 'Whole province, not an exact place', kh: 'ទូទាំងខេត្ត/រាជធានី មិនមែនទីតាំងជាក់លាក់ទេ' },
  MODEL_GRID: { en: 'Weather-model grid cell, not a station reading', kh: 'ក្រឡាម៉ូដែលអាកាសធាតុ មិនមែនស្ថានីយវាស់ទេ' },
  MARINE_GRID: { en: 'Sea-model grid cell near this place', kh: 'ក្រឡាម៉ូដែលសមុទ្រក្បែរទីនេះ' },
  RIVER_SEGMENT: { en: 'Modelled river segment near this place', kh: 'ផ្នែកទន្លេតាមម៉ូដែលក្បែរទីនេះ' },
  OFFICIAL_AREA: { en: 'Area named in the official warning', kh: 'តំបន់ក្នុងការព្រមានផ្លូវការ' },
};

const filled = (s: unknown): s is string => typeof s === 'string' && s.trim() !== '';

/** Alerts that may be shown for this place now. Anything incomplete, expired, resolved or for another place is dropped. */
export function visibleAlerts(raw: unknown, locationCode: string, now: number): ApiWeatherAlert[] {
  if (!Array.isArray(raw)) return [];
  return (raw as ApiWeatherAlert[]).filter(
    (a) =>
      !!a &&
      a.active === true &&
      (a.lifecycle === 'ACTIVE' || a.lifecycle === 'UNVERIFIED') &&
      a.locationCode === locationCode &&
      filled(a.expiresAt) &&
      Date.parse(a.expiresAt) > now &&
      typeof a.observedValue === 'number' &&
      Number.isFinite(a.observedValue) &&
      a.severity in SEVERITIES &&
      a.metric in TITLES &&
      [a.unit, a.provider, a.locationNameEn, a.locationNameKh, a.happeningEn, a.happeningKh].every(filled),
  );
}

const CLOCK = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Phnom_Penh', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
export function cambodiaTime(iso: string | null | undefined): string {
  const ms = Date.parse(iso ?? '');
  return Number.isNaN(ms) ? '–' : CLOCK.format(ms).replace(',', '');
}

export function formatValue(value: number, unit: string): string {
  const n = unit === '%' ? value.toFixed(0) : unit === 'm³/m³' ? value.toFixed(2) : unit === 'm³/s' ? Math.round(value).toLocaleString('en-US') : value.toFixed(1);
  if (unit === 'UV Index') return `UV Index ${n}`;
  return unit === '%' ? `${n}%` : `${n} ${unit}`;
}

function period(minutes: number | null | undefined): Text {
  if (minutes == null) return { en: 'period not stated', kh: 'មិនបញ្ជាក់រយៈពេល' };
  if (minutes === 0) return { en: 'at that time', kh: 'នៅពេលនោះ' };
  if (minutes === 60) return { en: 'over one hour', kh: 'ក្នុងមួយម៉ោង' };
  return { en: 'for the day', kh: 'សម្រាប់មួយថ្ងៃ' };
}

function when(a: ApiWeatherAlert): { label: Text; value: Text } {
  if (a.evidenceKind === 'PROVIDER_REPORTED') {
    const at = cambodiaTime(a.observedAt);
    return { label: { en: 'Reported at', kh: 'ម៉ោងរាយការណ៍' }, value: { en: at, kh: at } };
  }
  const range = `${cambodiaTime(a.validFrom)} – ${cambodiaTime(a.validTo)}`;
  return {
    label: a.evidenceKind === 'MODEL_ESTIMATE' ? { en: 'Model estimate for', kh: 'ការប៉ាន់ស្មានសម្រាប់' } : { en: 'Forecast valid', kh: 'ការព្យាករណ៍មានសុពលភាព' },
    value: { en: range, kh: range },
  };
}

const pair = (en: string | null | undefined, kh: string | null | undefined): Text | undefined => (filled(en) && filled(kh) ? { en, kh } : undefined);

/** Expects an alert that passed {@link visibleAlerts}. */
export function alertItem(a: ApiWeatherAlert): NotifItem {
  const title = a.alertType === 'PERSONAL_REMINDER' ? REMINDER : TITLES[a.metric];
  const value = formatValue(a.observedValue!, a.unit!);
  const span = period(a.metric === 'COASTAL_WAVE' ? 1440 : a.periodMinutes);
  const scope = SCOPES[a.evidenceScope ?? ''] ?? { en: '–', kh: '–' };
  return {
    id: `alert:${a.id}`,
    category: 'weather',
    tone: a.severity === 'HIGH' || a.severity === 'EXTREME' ? 'danger' : a.severity === 'INFO' ? 'teal' : 'warn',
    title: { en: `${title.en} · ${a.locationNameEn}`, kh: `${title.kh} · ${a.locationNameKh}` },
    happening: { en: a.happeningEn!, kh: a.happeningKh! },
    impact: pair(a.impactEn, a.impactKh),
    solution: pair(a.solutionEn, a.solutionKh),
    explanation: pair(a.explanationEn, a.explanationKh),
    severity: SEVERITIES[a.severity],
    facts: [
      { label: { en: 'Value', kh: 'តម្លៃ' }, value: { en: `${value} (${span.en})`, kh: `${value} (${span.kh})` } },
      when(a),
      { label: { en: 'Source', kh: 'ប្រភព' }, value: { en: a.provider!, kh: a.provider! } },
      { label: { en: 'Coverage', kh: 'វិសាលភាព' }, value: scope },
    ],
    unconfirmed: a.lifecycle === 'UNVERIFIED',
    aiAnalyzed: Boolean(a.aiAnalyzed),
    timestamp: a.triggeredAt,
    href: a.metric.startsWith('AGRI_') || a.metric === 'MORNING_BRIEFING' ? '/crop-prediction' : '/advice',
  };
}

const WHY_NOT_SENT: Record<string, Text> = {
  QUIET_HOURS: { en: 'It was quiet hours (22:00–06:00).', kh: 'ពេលនោះជាម៉ោងស្ងាត់ (22:00–06:00)។' },
  STALE_EVIDENCE: { en: 'The data became too old before it could be sent.', kh: 'ទិន្នន័យចាស់ពេកមុនពេលផ្ញើ។' },
  EVIDENCE_EXPIRED: { en: 'The data became too old before it could be sent.', kh: 'ទិន្នន័យចាស់ពេកមុនពេលផ្ញើ។' },
  CONDITIONS_BELOW_THRESHOLD: { en: 'Conditions dropped below the alert limit first.', kh: 'ស្ថានភាពបានធ្លាក់ក្រោមកម្រិតជូនដំណឹងមុនពេលផ្ញើ។' },
  NEWER_ALERT: { en: 'A newer alert replaced it.', kh: 'មានការជូនដំណឹងថ្មីជំនួសវិញ។' },
  CHANNEL_DISABLED: { en: 'This channel is switched off.', kh: 'មធ្យោបាយនេះត្រូវបានបិទ។' },
};
const NOT_VERIFIED: Text = { en: 'It could not be verified, so it was not sent.', kh: 'មិនអាចផ្ទៀងផ្ទាត់បាន ដូច្នេះមិនបានផ្ញើទេ។' };

/** What really happened, from the event type. Rows without a known type are not shown rather than guessed. */
export function logItem(log: ApiNotificationLog): NotifItem | null {
  const channel = log.channel?.toUpperCase() === 'TELEGRAM' ? 'TELEGRAM' : 'EMAIL';
  const ch = channel === 'TELEGRAM' ? 'Telegram' : 'Email';
  const same = (s: string): Text => ({ en: s, kh: s });
  const summary = same((log.message ?? '').split('\n').filter((l) => l.trim()).slice(0, 2).join(' · '));
  let title: Text;
  let happening = summary;
  let tone: NotifItem['tone'] = channel === 'TELEGRAM' ? 'telegram' : 'emerald';
  switch (log.eventType) {
    case 'SUBSCRIPTION_CONNECTED':
      title = { en: `${ch} connected`, kh: `បានភ្ជាប់ ${ch}` };
      happening = { en: 'Alerts will be sent here. No warning has been sent by connecting.', kh: 'ការជូនដំណឹងនឹងផ្ញើមកទីនេះ។ ការភ្ជាប់នេះមិនមែនជាការព្រមានទេ។' };
      break;
    case 'SUBSCRIPTION_DISCONNECTED':
      title = { en: `${ch} disconnected`, kh: `បានផ្ដាច់ ${ch}` };
      break;
    case 'PLAN_ACTIVATED':
      title = { en: 'Plan activated', kh: 'គម្រោងបានដំណើរការ' };
      break;
    case 'TEST_NOTIFICATION':
      title = { en: `TEST · ${ch} message`, kh: `សាកល្បង (TEST) · សារ ${ch}` };
      break;
    case 'WEATHER_ALERT_SENT':
      if (log.status !== 'SENT') return null;
      title = { en: `Weather alert sent by ${ch}`, kh: `បានផ្ញើការជូនដំណឹងអាកាសធាតុតាម ${ch}` };
      break;
    case 'WEATHER_ALERT_FAILED':
      tone = 'danger';
      title = { en: `${ch} alert not delivered`, kh: `ផ្ញើតាម ${ch} មិនបានជោគជ័យ` };
      happening =
        log.status === 'UNKNOWN'
          ? { en: 'We could not confirm whether it arrived.', kh: 'យើងមិនអាចបញ្ជាក់ថាបានទៅដល់ឬអត់ទេ។' }
          : { en: 'The message could not be sent.', kh: 'មិនអាចផ្ញើសារបានទេ។' };
      break;
    case 'WEATHER_ALERT_SUPPRESSED':
      tone = 'teal';
      title = { en: `${ch} alert was not sent`, kh: `មិនបានផ្ញើការជូនដំណឹងតាម ${ch}` };
      happening = WHY_NOT_SENT[log.errorMessage ?? ''] ?? NOT_VERIFIED;
      break;
    default:
      return null;
  }
  return { id: `log:${log.id}`, category: 'system', tone, title, happening, timestamp: log.sentAt, channel, href: '/sign-in' };
}

/** Newest first. */
export function buildItems(alerts: unknown, logs: unknown, locationCode: string, now: number): NotifItem[] {
  const system = (Array.isArray(logs) ? (logs as ApiNotificationLog[]) : []).slice(0, 12).map(logItem);
  return [...visibleAlerts(alerts, locationCode, now).map(alertItem), ...system.filter((i): i is NotifItem => i !== null)].sort(
    (a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp),
  );
}

/** `unavailable` is not the same as "nothing to report", and the bell must say which one it is. */
export type Feed = { state: 'loading' | 'ready' | 'unavailable'; data: unknown[] };
export const LOADING: Feed = { state: 'loading', data: [] };

/** A failed request keeps what was already known (it still expires by itself) but never adds anything. */
export function nextFeed(previous: Feed, result: unknown[] | null): Feed {
  return result ? { state: 'ready', data: result } : { state: 'unavailable', data: previous.data };
}
