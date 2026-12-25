// The income calculator, the 7-day check and the messages of the crop page. Synthetic weather only.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { isYoungTree, KNOWN_CROPS, knownCrop, SURVEY } from '../src/lib/domain/cropHarvest.ts';
import { EXCHANGE, income, MAX_PRICE_AGE_DAYS, parseAmount, priceOptions, tonnes, toUsd } from '../src/lib/domain/cropIncome.ts';
import { weekFacts } from '../src/lib/domain/fieldFacts.ts';
import { fieldQuestion, MAX_AI_QUESTION, MAX_OWN_QUESTION, photoAccepted, telegramShareUrl } from '../src/lib/domain/fieldMessage.ts';

const source = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
const typed = (nameEn) => knownCrop({ code: 'CUSTOM', nameEn })?.key ?? null;
const NOW = Date.parse('2026-12-25T12:00:00+07:00');
const CROPS = ['RICE_WET', 'RICE_DRY', 'CASSAVA', 'CORN', 'PEPPER', 'CASHEW'];

test('every price that is filled in has a date, a source and a link', () => {
  for (const c of CROPS) {
    const list = priceOptions(c, NOW);
    assert.ok(list.length, c);
    for (const p of list) {
      assert.match(p.date, /^2026-\d\d-\d\d$/);
      assert.ok(Date.parse(p.date) <= NOW, p.id);
      assert.ok(p.source.en && p.source.kh && p.label.kh && p.where.kh, p.id);
      assert.match(p.url, /^https:\/\//);
      assert.ok(p.low > 0 && p.low <= p.high, p.id);
    }
  }
  assert.match(SURVEY.url, /^https:\/\/nis\.gov\.kh\//);
  assert.match(EXCHANGE.date, /^2026-/);
});

test('a crop without a real price or average has an empty box', () => {
  for (const key of ['VEGETABLES', 'CUSTOM', 'MANGO']) assert.deepEqual(priceOptions(key, NOW), []);
  assert.equal(priceOptions('CASHEW', NOW)[0].low, 8200);
  // The survey does not say grain or cobs, and gives no average for pepper.
  for (const code of ['CORN', 'PEPPER']) assert.ok(priceOptions(code, NOW).every((p) => p.averageKgPerHa === undefined), code);
});

test('a typed crop finds its own average in both languages, and no other', () => {
  const cases = {
    Mango: 'MANGO', 'Keo Romeat mangoes': 'MANGO', 'ស្វាយកែវរមៀត': 'MANGO', 'Raw cashew': 'CASHEW', 'ស្វាយចន្ទី': 'CASHEW', 'ចន្ទី': 'CASHEW', Bananas: 'BANANA', 'ចេកអំបូង': 'BANANA',
    'សណ្តែកសៀង': 'SOYBEAN', 'សណ្ដែកសៀង': 'SOYBEAN', 'Sugar cane': 'SUGARCANE', 'ដូង': 'COCONUT', 'ល្ង': 'SESAME',
    Durian: null, Mangosteen: null, 'ដូងប្រេង': null, 'Oil palm': null, 'ក្រូចឆ្មារ': null, 'Rubber': null, Longan: null,
  };
  for (const [name, key] of Object.entries(cases)) assert.equal(typed(name), key, name);
  assert.equal(knownCrop({ code: 'RICE_WET', nameEn: 'Mango' }), null);
  for (const c of KNOWN_CROPS) {
    assert.equal(typed(c.name.en), c.key);
    assert.equal(typed(c.name.kh), c.key);
    assert.ok(c.kgPerHa > 0 && c.source.label.kh && /^https:\/\//.test(c.source.url), c.key);
  }
});

test('a new tree gets no harvest filled in', () => {
  const mango = knownCrop({ code: 'CUSTOM', nameEn: 'Mango' });
  assert.ok(isYoungTree(mango, '2026-12-26', NOW));
  assert.ok(isYoungTree(mango, '2024-06-01', NOW));
  assert.ok(!isYoungTree(mango, '2020-06-01', NOW));
  assert.ok(!isYoungTree(knownCrop({ code: 'CUSTOM', nameEn: 'Soybean' }), '2026-12-26', NOW));
  assert.ok(!isYoungTree(null, '2026-12-26', NOW));
  assert.deepEqual([tonnes(196_800), tonnes(6400), tonnes(25_380)], [{ value: 196.8, digits: 0 }, { value: 6.4, digits: 2 }, { value: 25.38, digits: 1 }]);
});

test('a price older than a year is no longer filled in', () => {
  const later = Date.parse('2026-07-31T00:00:00+07:00') + (MAX_PRICE_AGE_DAYS + 1) * 86_400_000;
  assert.deepEqual(priceOptions('RICE_WET', later), []);
  assert.equal(priceOptions('CORN', later).length, 2);
});

test('the value is harvest times price and nothing else', () => {
  assert.deepEqual(income(6400, 920, null), { valueKhr: 5_888_000, profitKhr: null, breakEvenKhr: null });
  assert.deepEqual(income(6400, 920, 6_400_000), { valueKhr: 5_888_000, profitKhr: -512_000, breakEvenKhr: 1000 });
  assert.equal(income(6400, 920, NaN).profitKhr, null);
  assert.equal(income(0, 920, 1000).breakEvenKhr, null);
  for (const [kg, price] of [[null, 920], [6400, null], [NaN, 920], [6400, NaN]]) assert.equal(income(kg, price, null), null);
  assert.equal(toUsd(EXCHANGE.rielPerUsd), 1);
});

test('numbers are read the way farmers write them', () => {
  const cases = { '1150': 1150, '1,150': 1150, '1.150': 1150, '១១៥០': 1150, '១.១៥០': 1150, ' 12 500 ': 12500, '1.5': 1.5, '2,5': 2.5, '1.250.000': 1250000, '0.150': 0.15 };
  for (const [text, value] of Object.entries(cases)) assert.equal(parseAmount(text), value, text);
  assert.equal(parseAmount(''), null);
  for (const text of ['abc', '-5', '1e9', '5 kg', '1,2,3']) assert.ok(Number.isNaN(parseAmount(text)), text);
});

const DATES = ['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31'];
const forecast = (change = {}) => ({
  stale: false,
  forecast: {
    daily: {
      time: DATES,
      precipitation_sum: [99, 1, 2, 0, 0, 3, 0, 0],
      et0_fao_evapotranspiration: [99, 4, 4, 4, 4, 4, 4, 4],
      temperature_2m_max: [99, 30, 31, 36, 32, 30, 30, 30],
      precipitation_probability_max: DATES.map(() => 10),
      wind_gusts_10m_max: DATES.map(() => 20),
      ...change,
    },
  },
});

test('the week starts today in Cambodia and never fills a gap', () => {
  const week = weekFacts(forecast(), NOW);
  assert.equal(week.days.length, 7);
  assert.equal(week.days[0].date, '2026-12-25');
  assert.deepEqual([week.rainMm, week.et0Mm, week.hottest, week.windiest], [6, 28, { date: '2026-12-27', maxTempC: 36 }, { date: '2026-12-25', gustKmh: 20 }]);
  const gap = weekFacts(forecast({ precipitation_sum: [0, 1, null, 0, 0, 0, 0, 0], temperature_2m_max: undefined }), NOW);
  assert.equal(gap.rainMm, null);
  assert.equal(gap.days[1].rainMm, null);
  assert.equal(gap.hottest, null);
  assert.equal(weekFacts({ ...forecast(), stale: true }, NOW), null);
  assert.equal(weekFacts(forecast(), NOW + 30 * 86_400_000), null);
  assert.equal(weekFacts({ stale: false, forecast: null }, NOW), null);
});

test('unknown flood risk is said plainly and never looks safe', () => {
  const page = source('app/(v2)/crop-prediction/WeekCheck.tsx');
  assert.match(page, /River flood: not known/);
  assert.match(page, /This does not mean the area is safe/);
  assert.match(page, /Not an amount to pump/);
  assert.doesNotMatch(page, /'green'/);
});

test('the longest question fits and keeps its rules', () => {
  for (const lang of ['kh', 'en']) {
    const q = fieldQuestion({
      lang, place: 'ក'.repeat(150), crop: 'ខ'.repeat(80), area: 99999.99, plantingDate: '2026-12-25', irrigated: true, own: 'គ'.repeat(900), hasPhoto: true,
    });
    assert.ok(q.length < MAX_AI_QUESTION, `${lang} ${q.length}`);
    assert.ok(q.includes('គ'.repeat(MAX_OWN_QUESTION)));
    assert.match(q, lang === 'kh' ? /កុំប៉ាន់ស្មានទិន្នផល/ : /Do not estimate a harvest/);
  }
});

test('only real photo types up to 10 MB are accepted', () => {
  assert.ok(photoAccepted({ type: 'image/jpeg', size: 5 }));
  for (const file of [{ type: 'image/gif', size: 5 }, { type: 'image/png', size: 0 }, { type: 'image/png', size: 10 * 1024 * 1024 + 1 }]) assert.ok(!photoAccepted(file));
});

test('a shared message holds no income', () => {
  const url = new URL(telegramShareUrl('https://example.test/crop-prediction', 'ស្រូវ & rain 5%\nline'));
  assert.equal(url.searchParams.get('text'), 'ស្រូវ & rain 5%\nline');
  const report = source('app/(v2)/crop-prediction/HarvestPreview.tsx');
  const share = report.slice(report.indexOf('const shareText'), report.indexOf('const tabs'));
  assert.doesNotMatch(share, /income|៛|price/i);
});

test('the mouse wheel over the crop map scrolls the page', () => {
  assert.match(source('app/(v2)/crop-prediction/FarmLocationMap.tsx'), /scrollWheelZoom: false/);
});
