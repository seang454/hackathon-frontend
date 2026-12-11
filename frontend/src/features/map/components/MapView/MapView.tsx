'use client';
import { memo, useEffect, useMemo, useRef, type MouseEvent } from 'react';
import { useReducedMotion } from 'motion/react';
import { useLanguage } from '@/providers/LanguageProvider';
import { LEVELS } from '@/lib/domain/levels';
import { levelOf, nowAlerts } from '@/lib/domain/rules';
import type { CommuneDetail, MapCommune, MapProvince, ProvinceMap, Reading } from '@/types/api';
import type { MapMode } from '@/types/domain';
import type { T } from '@/lib/i18n/translate';

const W = 1000;
const H = 835;
type Box = [number, number, number, number];
const boxCache = new Map<string, Box>();

/** Bounding box of a province path, padded and fitted to the map's aspect ratio. */
function bboxOf(p: MapProvince): Box {
  const hit = boxCache.get(p.code);
  if (hit) return hit;
  const n = (p.path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i + 1 < n.length; i += 2) {
    x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]);
    y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]);
  }
  const s = Math.max(x1 - x0, ((y1 - y0) * W) / H) * 1.12;
  const box: Box = [(x0 + x1) / 2 - s / 2, (y0 + y1) / 2 - (s * H) / W / 2, s, (s * H) / W];
  boxCache.set(p.code, box);
  return box;
}

interface Props {
  map: ProvinceMap;
  communes: MapCommune[] | undefined;
  readings: Record<string, Reading> | undefined;
  commune: CommuneDetail;
  mode: MapMode;
  onPickCommune: (code: string) => void;
  onPickProvince: (provinceCode: string) => void;
}

/** Cambodia / province map. The viewBox glides between views (750 ms, instant under reduced motion). */
export function MapView({ map, communes, readings, commune, mode, onPickCommune, onPickProvince }: Props) {
  const { t } = useLanguage();
  const reduce = useReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  const vb = useRef<Box>([0, 0, W, H]);
  const province = map.provinces.find((p) => p.code === commune.provinceCode);
  const inProvince = mode === 'province' && !!province;
  const target = useMemo<Box>(() => (inProvince && province ? bboxOf(province) : [0, 0, W, H]), [inProvince, province]);
  const sc = target[2] / W;

  useEffect(() => {
    const from = [...vb.current] as Box;
    const start = performance.now();
    const dur = reduce ? 0 : 750;
    let raf = 0;
    const step = (now: number) => {
      const k = dur ? Math.min(1, (now - start) / dur) : 1;
      const e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
      vb.current = from.map((v, i) => v + (target[i] - v) * e) as Box;
      svgRef.current?.setAttribute('viewBox', vb.current.join(' '));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, reduce]);

  const onClick = (e: MouseEvent<SVGSVGElement>) => {
    const el = (e.target as Element).closest<SVGElement>('[data-c],[data-p]');
    if (!el) return;
    if (el.dataset.c) onPickCommune(el.dataset.c);
    else if (el.dataset.p) onPickProvince(el.dataset.p);
  };

  const r = (inProvince ? 9 : 11) * sc;
  const fs = (inProvince ? 19 : 24) * sc;
  const right = commune.x < target[0] + target[2] * 0.62;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={t.L(`Map of Cambodia. Selected: ${commune.en}, ${commune.province.en}.`, `ផែនទីកម្ពុជា។ បានជ្រើស៖ ${commune.kh}, ${commune.province.kh}។`)}
      onClick={onClick}
      className="wfc-map block h-auto w-full rounded-2xl bg-sky-50"
      style={{ aspectRatio: `${W}/${H}` }}
    >
      <Provinces provinces={map.provinces} readings={readings} selected={commune.provinceCode} inProvince={inProvince} t={t} />
      {inProvince && communes && <Communes communes={communes} selected={commune.code} sc={sc} t={t} />}
      {inProvince && province && <path d={province.path} style={{ fill: 'none', stroke: '#14212e', strokeWidth: 2 * sc, pointerEvents: 'none' }} />}
      <circle className="wfc-pulse" cx={commune.x} cy={commune.y} r={r} fill="#e8730c" style={{ pointerEvents: 'none' }} />
      <circle cx={commune.x} cy={commune.y} r={r} fill="#e8730c" stroke="#fff" strokeWidth={2.5 * sc} style={{ pointerEvents: 'none' }} />
      <text className="ml" x={commune.x + (right ? 1 : -1) * r * 1.6} y={commune.y + fs * 0.35} fontSize={fs} strokeWidth={4 * sc} textAnchor={right ? 'start' : 'end'}>
        {t.pick(commune)}
      </text>
    </svg>
  );
}

const Provinces = memo(function Provinces({
  provinces, readings, selected, inProvince, t,
}: { provinces: MapProvince[]; readings: Record<string, Reading> | undefined; selected: string; inProvince: boolean; t: T }) {
  return provinces.map((p) => {
    const lvl = levelOf(nowAlerts(readings?.[p.code]));
    const on = p.code === selected;
    const fill = inProvince ? (on ? '#e9eef3' : '#cdd7e0') : `color-mix(in srgb, ${LEVELS[lvl].color} ${on ? 70 : 30}%, #e9eef3)`;
    return (
      <path key={p.code} className="pv" data-p={p.code} d={p.path} style={{ fill, stroke: on && !inProvince ? '#14212e' : '#fff', strokeWidth: on ? 2 : 1 }}>
        <title>{`${t.pick(p)} · ${t.pick(LEVELS[lvl])}`}</title>
      </path>
    );
  });
});

const Communes = memo(function Communes({ communes, selected, sc, t }: { communes: MapCommune[]; selected: string; sc: number; t: T }) {
  return communes.map((c) =>
    c.path ? (
      <path key={c.code} className={`cm${c.code === selected ? ' on' : ''}`} data-c={c.code} d={c.path} strokeWidth={0.8 * sc}>
        <title>{t.pick(c)}</title>
      </path>
    ) : (
      <circle key={c.code} className="ap" data-c={c.code} cx={c.x} cy={c.y} r={6 * sc}>
        <title>{`${t.pick(c)} (${t.L('approximate', 'ប្រហាក់ប្រហែល')})`}</title>
      </circle>
    ),
  );
});
