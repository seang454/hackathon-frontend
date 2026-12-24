// Guards against showing numbers or promises that no data supports. Synthetic data only.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { adviceFor, AUDIENCE_ORDER } from '../src/lib/domain/advice.ts';
import { fieldFacts } from '../src/lib/domain/fieldFacts.ts';
import { formatLayerMetric, METRIC_FIELD, metricValue } from '../src/features/radar/radarMetrics.ts';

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
  assert.match(page, /p\.active && !p\.apiAccess/);
  assert.doesNotMatch(page, /Priority API|Full API|Telegram & Email/);
});
