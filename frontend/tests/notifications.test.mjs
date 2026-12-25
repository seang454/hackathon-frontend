// Synthetic data only. Run with `npm test` (Node 22.18 or newer strips the TypeScript types).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { alertItem, buildItems, DISCLAIMER, formatValue, LOADING, logItem, nextFeed, OFFICIAL_LINKS, visibleAlerts } from '../src/lib/domain/notifications.ts';

const NOW = Date.parse('2026-06-01T07:00:00Z');
const rain = {
  id: 1, locationCode: '120404', locationNameEn: "Tuek L'ak Ti Muoy, Phnom Penh", locationNameKh: 'ទឹកល្អក់ទី ១, រាជធានីភ្នំពេញ',
  metric: 'PRECIP_MM', alertType: 'PUBLIC_HAZARD', observedValue: 38.5, unit: 'mm', periodMinutes: 60, severity: 'HIGH',
  happeningEn: 'Model-estimated hourly rainfall.', happeningKh: 'ទឹកភ្លៀងប្រចាំម៉ោង។', impactEn: 'a', impactKh: 'ក', solutionEn: 'b', solutionKh: 'ខ',
  provider: 'Open-Meteo', evidenceKind: 'MODEL_ESTIMATE', evidenceScope: 'MODEL_GRID', validFrom: '2026-06-01T06:00:00Z', validTo: '2026-06-01T07:00:00Z',
  expiresAt: '2026-06-01T08:30:00Z', lifecycle: 'ACTIVE', triggeredAt: '2026-06-01T07:00:00Z', active: true,
};
const shown = (change) => visibleAlerts([{ ...rain, ...change }], '120404', NOW).length;

test('a verified backend alert is shown with its facts', () => {
  const [item] = buildItems([rain], [], '120404', NOW);
  assert.equal(item.title.en, "Heavy rain · Tuek L'ak Ti Muoy, Phnom Penh");
  assert.equal(item.title.kh, 'ភ្លៀងធ្លាក់ខ្លាំង · ទឹកល្អក់ទី ១, រាជធានីភ្នំពេញ');
  assert.equal(item.severity.en, 'High');
  const facts = item.facts.map((f) => `${f.label.en}: ${f.value.en}`);
  assert.deepEqual(facts, [
    'Value: 38.5 mm (over one hour)',
    'Model estimate for: 01/06/2026 13:00 – 01/06/2026 14:00',
    'Source: Open-Meteo',
    'Coverage: Weather-model grid cell, not a station reading',
  ]);
  assert.equal(item.timestamp, rain.triggeredAt);
});

test('expired, resolved, foreign or incomplete alerts are dropped', () => {
  assert.equal(shown({}), 1);
  for (const change of [
    { active: false }, { lifecycle: 'RESOLVED' }, { lifecycle: 'EXPIRED' }, { lifecycle: undefined }, { locationCode: '120405' }, { locationCode: '12' },
    { expiresAt: '2026-06-01T06:59:00Z' }, { expiresAt: null }, { unit: null }, { provider: '' }, { locationNameEn: null }, { observedValue: null },
    { observedValue: NaN }, { severity: 'CRITICAL' }, { metric: 'SOMETHING' },
  ]) assert.equal(shown(change), 0, JSON.stringify(change));
});

test('an alert the last check could not confirm is marked, not removed', () => {
  assert.equal(alertItem({ ...rain, lifecycle: 'UNVERIFIED' }).unconfirmed, true);
});

test('an AI explanation is kept apart from the fixed text and needs both languages', () => {
  const item = alertItem({ ...rain, explanationEn: 'Walk slowly.', explanationKh: 'សូមដើរយឺតៗ។' });
  assert.deepEqual(item.explanation, { en: 'Walk slowly.', kh: 'សូមដើរយឺតៗ។' });
  assert.deepEqual(item.solution, alertItem(rain).solution);
  for (const change of [{}, { explanationEn: 'Walk slowly.', explanationKh: null }]) assert.equal(alertItem({ ...rain, ...change }).explanation, undefined);
  const bell = readFileSync(new URL('../src/components/layout/NotificationBell/NotificationBell.tsx', import.meta.url), 'utf8');
  assert.match(bell, /AI explanation \(it can be wrong\)/);
});

// 37
test('a failed request creates nothing and is not reported as clear', () => {
  assert.deepEqual(nextFeed(LOADING, null), { state: 'unavailable', data: [] });
  assert.deepEqual(nextFeed({ state: 'ready', data: [rain] }, null), { state: 'unavailable', data: [rain] });
  assert.equal(nextFeed(LOADING, []).state, 'ready');
  for (const bad of [null, undefined, {}, 'x']) assert.deepEqual(buildItems(bad, bad, '120404', NOW), []);
});

// 36
test('the bell has no path from drills, forecasts or the browser clock to a warning', () => {
  const bell = readFileSync(new URL('../src/components/layout/NotificationBell/NotificationBell.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(bell, /useWeather|WeatherProvider|scenario|toISOString|status\.alerts|warningStatus/);
});

// 40
test('system events say what really happened', () => {
  const log = { id: 1, channel: 'TELEGRAM', message: 'm', status: 'RECORDED', sentAt: '2026-06-01T07:00:00Z' };
  const title = (change) => logItem({ ...log, ...change })?.title.en;
  assert.equal(title({ eventType: 'SUBSCRIPTION_CONNECTED' }), 'Telegram connected');
  assert.equal(title({ eventType: 'SUBSCRIPTION_DISCONNECTED' }), 'Telegram disconnected');
  assert.equal(title({ eventType: 'PLAN_ACTIVATED' }), 'Plan activated');
  assert.equal(title({ eventType: 'TEST_NOTIFICATION' }), 'TEST · Telegram message');
  assert.equal(title({ eventType: 'WEATHER_ALERT_SENT', status: 'SENT' }), 'Weather alert sent by Telegram');
  assert.equal(title({ eventType: 'WEATHER_ALERT_SENT', status: 'UNKNOWN' }), undefined);
  assert.equal(title({ eventType: 'WEATHER_ALERT_FAILED', status: 'FAILED' }), 'Telegram alert not delivered');
  assert.equal(title({ eventType: 'WEATHER_ALERT_SUPPRESSED' }), 'Telegram alert was not sent');
  assert.equal(title({ status: 'SENT' }), undefined, 'a row without an event type is not guessed');
  assert.match(logItem({ ...log, eventType: 'WEATHER_ALERT_SUPPRESSED', errorMessage: 'QUIET_HOURS' }).happening.en, /quiet hours/);
});

test('units, disclaimer and links', () => {
  assert.equal(formatValue(9, 'UV Index'), 'UV Index 9.0');
  assert.equal(formatValue(45000, 'm³/s'), '45,000 m³/s');
  assert.equal(formatValue(0.22, 'm³/m³'), '0.22 m³/m³');
  assert.equal(formatValue(80, '%'), '80%');
  assert.match(DISCLAIMER, /not an official warning\. Follow MOWRAM \/ NCDM\.$/);
  assert.ok(OFFICIAL_LINKS.every((l) => l.url.startsWith('https://') && !l.url.includes('ncdm')));
});
