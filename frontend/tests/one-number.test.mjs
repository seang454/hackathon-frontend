// One value must look the same on every page, and names and warnings must explain themselves. Synthetic numbers only.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { heatRating, uvRating, uvTime } from '../src/lib/domain/healthGuide.ts';
import { provinceTitle } from '../src/lib/domain/placeNames.ts';

const source = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

test('Home and Advice use the same reading and the same groups', () => {
  const advice = source('features/advice-page/components/SafetyIntelCards/SafetyIntelCards.tsx');
  assert.doesNotMatch(advice, /health-guide/, 'a second address gave other numbers under the same label');
  for (const page of [advice, source('features/home/components/V3HomePage/V3SavedReadingsCard.tsx')]) assert.match(page, /uvRating\(/);
});

test('heat and UV groups', () => {
  assert.deepEqual([33.9, 34, 37.9, 38].map((c) => heatRating(c).label.en), ['Normal', 'Hot', 'Hot', 'Very hot']);
  assert.deepEqual([0, 2.4, 2.5, 5.4, 6, 8, 11].map((u) => uvRating(u).label.en), ['Low', 'Low', 'Moderate', 'Moderate', 'High', 'Very high', 'Extreme']);
  for (const missing of [null, undefined, NaN]) {
    assert.equal(heatRating(missing).tone, 'none');
    assert.equal(uvRating(missing).tone, 'none');
  }
});

test('an older UV value shows its own time', () => {
  const reading = (updated, uvUpdated, uv = 4) => ({ updated, uvUpdated, uv });
  assert.equal(uvTime(reading('2026-12-25T17:00:00', '2026-12-25T16:10:00')), '16:10');
  assert.equal(uvTime(reading('2026-12-25T17:00:00', '2026-12-25T16:55:00')), null);
  assert.equal(uvTime(reading('2026-12-25T17:00:00', null)), null);
  assert.equal(uvTime(reading('2026-12-25T17:00:00', '2026-12-25T16:10:00', null)), null);
});

test('the capital is not called a province', () => {
  assert.deepEqual(provinceTitle({ en: 'Phnom Penh', kh: 'រាជធានីភ្នំពេញ' }), { en: 'Phnom Penh', kh: 'រាជធានីភ្នំពេញ' });
  assert.deepEqual(provinceTitle({ en: 'Kampot', kh: 'កំពត' }), { en: 'Kampot province', kh: 'ខេត្តកំពត' });
  for (const page of ['features/advice-page/components/AdvicePage/AdvicePage.tsx', 'features/map-page/components/MapPage/MapPage.tsx', 'features/home/components/V3HomePage/V3HomePage.tsx']) {
    assert.doesNotMatch(source(page), /ខេត្ត\$\{/, page);
  }
});

test('gusts are called gusts in Khmer too', () => {
  assert.doesNotMatch(source('features/provinces-page/components/ProvinceList/ProvinceList.tsx'), /'Gusts[^']*', 'ខ្យល់( គ\.ម\/ម៉ោង)?'/);
});
