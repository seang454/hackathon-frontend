// Guards against showing numbers or promises that no data supports. Synthetic data only.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { adviceFor, AUDIENCE_ORDER } from '../src/lib/domain/advice.ts';
import { fieldFacts } from '../src/lib/domain/fieldFacts.ts';
import { formatLayerMetric, METRIC_FIELD, metricValue, provinceReadingLabel, readingProvince } from '../src/features/radar/radarMetrics.ts';

const source = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
const reading = {
  tempC: 34, feelsLikeC: 41, heatIndexC: 40, rainMm: 5, humidity: 70, windKmh: 9, gustKmh: 22, windDir: 'SW',
  cloud: 60, condition: 'Rain', updated: '', pm25: 18, pm10: 30, usEpaIndex: 2, uv: 5,
};

test('every radar value comes from a named API field, or there is none', () => {
  for (const [layer, field] of Object.entries(METRIC_FIELD)) {
    assert.equal(metricValue(layer, reading), field === null ? null : reading[field], layer);
  }
  for (const layer of ['pressure', 'waves', 'thunder']) {
    assert.equal(METRIC_FIELD[layer], null);
    assert.equal(formatLayerMetric(layer, reading, 'en').value, 'No data');
    assert.equal(formatLayerMetric(layer, reading, 'kh').value, 'គ្មានទិន្នន័យ');
  }
  assert.equal(metricValue('aqi', { ...reading, pm25: null }), null);
  assert.equal(metricValue('temp', undefined), null);
});

test('no warning never becomes "good" or "safe"', () => {
  for (const audience of AUDIENCE_ORDER) {
    const { en, kh } = adviceFor(undefined, audience);
    assert.match(en, /^Nothing passed the limits we check/);
    assert.doesNotMatch(en, /good|safe|ideal|no .*risk|won.t/i);
    assert.doesNotMatch(kh, /ល្អ|សុវត្ថិភាព|មិនមានហានិភ័យ|មិនរំខាន/);
  }
});

test('fishers are told that waves were not checked', () => {
  const heat = { type: 'heat', level: 'yellow', day: 0, value: 36 };
  for (const alert of [undefined, heat]) {
    assert.match(adviceFor(alert, 'fisher').en, /did not check waves/);
    assert.match(adviceFor(alert, 'fisher').kh, /មិនបានពិនិត្យរលកសមុទ្រ/);
  }
});

test('field weather uses the current Cambodia hour and never fills a gap', () => {
  const start = Date.UTC(2026, 5, 10);
  const time = Array.from({ length: 72 }, (_, i) => new Date(start + i * 3_600_000).toISOString().slice(0, 16));
  const raw = {
    stale: false,
    forecast: {
      hourly: { time, precipitation: time.map((_, i) => (i < 12 ? 9 : 0.5)), soil_moisture_3_to_9cm: time.map((_, i) => i / 100) },
      daily: { time: ['2026-06-10', '2026-06-11'], et0_fao_evapotranspiration: [4.2, 9] },
    },
  };
  const noon = Date.parse('2026-06-10T12:20:00+07:00');
  assert.deepEqual(fieldFacts(raw, noon), { et0Mm: 4.2, rain24hMm: 12, soilMoisture: 0.12 });
  const empty = { et0Mm: null, rain24hMm: null, soilMoisture: null };
  assert.deepEqual(fieldFacts({ ...raw, stale: true }, noon), empty);
  assert.deepEqual(fieldFacts(raw, noon + 30 * 86_400_000), empty);
  raw.forecast.hourly.precipitation[20] = null;
  assert.equal(fieldFacts(raw, noon).rain24hMm, null);
});

test('the crop page has no invented yield, suitability or stand-in crop', () => {
  const preview = source('app/(v2)/crop-prediction/HarvestPreview.tsx');
  assert.doesNotMatch(preview, /t\/ha|tonnes|MAFF|NIS|suitability|Suitable|Best crops|TPerHa/);
  const page = source('app/(v2)/crop-prediction/page.tsx');
  assert.doesNotMatch(page, /RICE_WET|cropList\[0\]|minTempC|minSoilMoisture|Expected yield|Verdict/);
});

test('the billing page does not sell what does not exist', () => {
  const page = source('features/billing/BillingPage.tsx');
  assert.doesNotMatch(page, /Priority API|Full API|Telegram & Email/);
});

test('a missing province reading is never replaced by another province', () => {
  const provinces = [{ code: '12', reading }, { code: '15' }];
  assert.equal(readingProvince(provinces, '15', '12').code, '15');
  assert.equal(formatLayerMetric('temp', readingProvince(provinces, '15', '12').reading, 'en').value, 'No data');
  assert.equal(readingProvince(provinces, null, '12').code, '12');
  assert.equal(readingProvince(provinces, '99', '12'), null);
  assert.equal(provinceReadingLabel('Takeo', 'en'), 'Province reading: Takeo');
  assert.match(provinceReadingLabel('តាកែវ', 'kh'), /ខេត្ត.*តាកែវ/);
});

test('weather service data is not called a station or live radar measurement', () => {
  for (const path of [
    'features/about-page/components/ReadingAge/ReadingAge.tsx',
    'features/about-page/components/WhatIsReal/WhatIsReal.tsx',
    'features/home/components/V3HomePage/V3SavedReadingsCard.tsx',
  ]) {
    assert.doesNotMatch(source(path), /station|ស្ថានីយ|Measured/i, path);
    assert.match(source(path), /WeatherAPI\.com/, path);
  }
  assert.doesNotMatch(source('features/radar/LiveRadarPage.tsx'), /Doppler|Live now|fallbackStation/);
});

test('missing climate data has no zero and no drought remark', () => {
  const page = source('features/analytics/AnalyticsPage.tsx');
  assert.doesNotMatch(page, /assessment(En|Kh)/);
  for (const field of ['avgMaxTempC', 'avgMinTempC', 'totalRainfallMm', 'rainyDaysCount']) {
    assert.ok(page.includes(`climate.data.${field} === null ? noData`), field);
  }
});

test('a young reading is given in minutes, and never as "now"', async () => {
  const { ageText } = await import('../src/lib/domain/age.ts');
  const t = { L: (en) => en, digits: String };
  const now = Date.parse('2026-12-25T10:30:00+07:00');
  assert.equal(ageText('2026-12-25 10:29', now, t), '1 minute old');
  assert.equal(ageText('2026-12-25 09:45', now, t), '45 minutes old');
  assert.equal(ageText('2026-12-25 09:30', now, t), '1 hour old');
  assert.equal(ageText('2026-12-23 10:30', now, t), '2 days old');
});

test('missing values are not replaced and maps show their credits', () => {
  const analytics = source('features/analytics/AnalyticsPage.tsx');
  assert.doesNotMatch(analytics, /tempC \?\? 0|feelslikeC \?\? r\.tempC/);
  const canvas = source('features/radar/CambodiaRadarCanvas.tsx');
  assert.doesNotMatch(canvas, /\?\? 'NE'|windKmh \?\? 10/);
  for (const file of ['features/radar/CambodiaRadarCanvas.tsx', 'features/map-page/components/LeafletMap/LeafletMap.tsx', 'app/(v2)/crop-prediction/FarmLocationMap.tsx']) {
    assert.match(source(file), /control\.attribution/, file);
    assert.match(source(file), /Esri/, file);
  }
  assert.doesNotMatch(source('features/home/components/V3HomePage/V3SavedReadingsCard.tsx'), /Safe outdoors|Day peak|Good air/);
});

test('a long chat never lengthens the question', () => {
  const chat = source('features/ai-chat/AiChatPage.tsx');
  assert.match(chat, /maxLength=\{MAX_QUESTION\}/);
  assert.doesNotMatch(chat, /Previous conversation context/);
});

test('the API page never keeps a key', () => {
  const page = source('features/developers/ApiKeys.tsx');
  assert.doesNotMatch(page, /localStorage|sessionStorage|console\./);
});

test('API access is promised only for a plan that has it, and the price comes from the backend', () => {
  const page = source('features/billing/BillingPage.tsx');
  assert.match(page, /plan\.apiAccess && \(/);
  assert.doesNotMatch(page, /19\.99|\$10/);
  assert.match(source('features/developers/DevelopersPage.tsx'), /Open-Meteo \(CC BY 4\.0\)/);
});

test('the API guide says that warnings are not official and an empty list is not "safe"', () => {
  const guide = source('features/developers/DevelopersPage.tsx');
  assert.match(guide, /not official warnings/);
  assert.match(guide, /empty list does not mean that a place is safe/);
  assert.match(guide, /AI can be wrong/);
});

test('spraying times are never called the best, and an empty list is explained', () => {
  const preview = source('app/(v2)/crop-prediction/HarvestPreview.tsx');
  assert.doesNotMatch(preview, /Best 3-hour|OPTIMAL|irrigation\.action/);
  assert.match(preview, /No suitable time was found/);
  assert.match(preview, /Follow the product label/);
});

test('an ended QR code is not shown and a new one can be made', () => {
  const billing = source('features/billing/BillingPage.tsx');
  assert.match(billing, /c\.qrExpiresAt \?\? c\.expiresAt/);
  assert.match(billing, /settled \|\| secondsLeft === 0/);
  assert.match(billing, /Make a new QR code/);
});

test('an unfinished payment can be cancelled, and one that was paid is shown as paid', () => {
  const billing = source('features/billing/BillingPage.tsx');
  assert.match(billing, /billing\/cancel\/\$\{encodeURIComponent\(payment\.md5\)\}/);
  assert.match(billing, /if \(data\.subscriptionActivated\) \{\s+reopen\(payment\);\s+setPaymentResult\(data\);/);
});

test('only a press on the button asks the bank, and its own error text is never shown', () => {
  const billing = source('features/billing/BillingPage.tsx');
  assert.match(billing, /manual \? '\?ask=true' : ''/);
  assert.match(billing, /paymentResult\.notice : checkout\?\.notice\) === 'BANK_LIMIT'/);
  assert.doesNotMatch(billing, /paymentResult\??\.message/);
});

test('a buyer can pay while Bakong is blocked, and the QR code disappears once they say they paid', () => {
  const billing = source('features/billing/BillingPage.tsx');
  assert.match(billing, /personLooks = !settled && !!\(paymentResult \? paymentResult\.buyerPaidAt : checkout\?\.buyerPaidAt\)/);
  const withoutCode = billing.indexOf(') : personLooks ? (');
  assert.ok(withoutCode > 0 && withoutCode < billing.indexOf('src={qrDataUrl}'));
  assert.match(billing, /You can still pay\. After that, press “I’ve paid”, and a person will look for your payment before your plan starts/);
  assert.match(billing, /Do not pay again\. You can close this page/);
  assert.match(billing, /void cancelPayment\(checkout\)/, 'a way back after pressing it by mistake');
  assert.match(billing, /bankLimit && !settled && !personLooks && secondsLeft > 0/, 'never "you can pay" next to an ended QR code');
  assert.doesNotMatch(billing, /wait until tomorrow|try again tomorrow/);
  assert.match(billing, /startedAt\.format\(new Date\(p\.createdAt\)\)/);
});

test('an administrator sees which payment to look for, and is asked before confirming', () => {
  const admin = source('features/admin/AdminAccounts.tsx');
  assert.match(admin, /p\.buyerPaidAt && \(/);
  assert.match(admin, /The buyer says they paid\. Look for the money/);
  assert.match(admin, /Did you see this/);
  assert.match(admin, /payments\/\$\{id\}\/confirm/);
});

test('the API guide has examples that work in Windows PowerShell', () => {
  const guide = source('features/developers/DevelopersPage.tsx');
  assert.match(guide, /windows: `curl\.exe -H/);
  assert.match(guide, /windows: `Invoke-RestMethod -Method Post/);
  assert.match(guide, /<Example \{\.\.\.READ\} \/>[\s\S]*<Example \{\.\.\.ASK\} \/>/);
});

test('an alert rule can use a connected place, and a test message shows its real result', () => {
  const admin = source('features/admin/AdminPage.tsx');
  assert.match(admin, /s\.userId === session\.userId/);
  assert.match(admin, /\.\.\.connected\.map\(\(c\) => \(\{ value: c/);
  assert.match(admin, /website only/);
  assert.match(admin, /result === 'SENT'/);
  assert.doesNotMatch(admin, /setLoading\(true\);\s+setBanner\(null\)/);
});
