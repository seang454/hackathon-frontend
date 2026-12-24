import type { CommuneDetail, ForecastDay } from '@/types/api';
import type { Alert, Audience, Lang } from '@/types/domain';
import { AUDIENCES } from './advice';
import { LEVELS } from './levels';
import { ALERT_TITLE, alertMessage, noWarningMessage } from './rules';

interface ShareInput {
  commune: CommuneDetail;
  top: Alert | undefined;
  drill: boolean;
  advice: string;
  audience: Audience;
  lang: Lang;
  /** Sentence to use instead of the default, which says "right now" for saved readings. */
  message?: string;
}

/** Telegram-style message text. A preview only: nothing is sent. */
export function alertText({ commune: c, top, drill, advice, audience, lang, message }: ShareInput): string {
  const K = lang === 'kh';
  const lvl = top ? LEVELS[top.level] : LEVELS.green;
  const head = top
    ? `${K ? 'ការព្រមាន៖ ' : 'Warning: '}${ALERT_TITLE[top.type][lang]} (${K ? lvl.kh : lvl.en})`
    : K ? 'អាកាសធាតុធម្មតា' : 'Normal weather';
  const place = K ? `${c.kh} · ${c.district.kh} · ${c.province.kh}` : `${c.en} · ${c.district.en} · ${c.province.en}`;
  const src = drill ? (K ? 'លេខសមយុទ្ធ' : 'drill numbers') : K ? 'Open-Meteo ផ្ទាល់' : 'Live Open-Meteo';
  return [
    `${drill ? (K ? '[សមយុទ្ធ មិនមែនពិត] ' : '[DRILL, NOT REAL] ') : ''}${head}`,
    `${K ? 'ទីតាំង៖ ' : 'Where: '}${place}`,
    '',
    message ?? (top ? alertMessage(top, lang) : noWarningMessage(lang)),
    '',
    `${K ? 'ដំបូន្មាន' : 'Advice'} (${AUDIENCES[audience][lang]})${K ? '៖ ' : ': '}${advice}`,
    '',
    `${K ? 'ប្រភព៖ ' : 'Source: '}${src} + DataEF`,
  ].join('\n');
}

/** Common Alerting Protocol record (JSON form) for agencies. Status is Exercise for drills and Test otherwise. */
export function capRecord(c: CommuneDetail, top: Alert | undefined, drill: boolean, days: ForecastDay[], dated?: { kh: string; en: string; readingTime?: string }) {
  const now = new Date().toISOString();
  const level = top ? top.level : 'green';
  // Version 2 passes dated sentences. A saved reading is in the past, so it must not look immediate.
  const past = !!dated && !!top && top.day < 0;
  const onset = past ? dated.readingTime : top && top.day >= 0 ? days[top.day]?.date : days[0]?.date;
  return {
    identifier: `KH-WFC-${c.code}-${now.slice(0, 16).replace(/\D/g, '')}`,
    sender: 'alerts@weather.seang.shop',
    sent: now,
    status: drill ? 'Exercise' : 'Test',
    msgType: 'Alert',
    scope: 'Public',
    info: [
      {
        language: 'km-KH',
        category: 'Met',
        event: top ? ALERT_TITLE[top.type].kh : 'គ្មានការព្រមាន',
        urgency: past ? 'Past' : top ? (top.day <= 0 ? 'Immediate' : 'Expected') : 'Unknown',
        severity: LEVELS[level].severity,
        // A relayed province reading is not our own observation, and a forecast has no verified likelihood.
        certainty: top && !past ? 'Possible' : 'Unknown',
        onset,
        headline: dated?.kh ?? (top ? alertMessage(top, 'kh') : noWarningMessage('kh')),
        area: {
          areaDesc: `${c.kh}, ${c.district.kh}, ${c.province.kh}`,
          circle: `${c.lat},${c.lon} 5`,
          geocode: { valueName: 'commune_code_2025', value: c.code },
        },
      },
      { language: 'en-US', event: top ? ALERT_TITLE[top.type].en : 'No warning', headline: dated?.en ?? (top ? alertMessage(top, 'en') : noWarningMessage('en')) },
    ],
  };
}
