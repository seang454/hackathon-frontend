'use client';
import { memo, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { animate, motion, AnimatePresence, useMotionValue, useReducedMotion } from 'motion/react';
import { useLanguage } from '@/providers/LanguageProvider';
import type { CommuneDetail, MapCommune, MapProvince, ProvinceMap } from '@/types/api';
import type { Level } from '@/types/domain';
import { boxOf, type Box } from '../../lib/boxes';
import s from './MapCanvas.module.css';

export type Zoom = 'country' | 'province' | 'commune';
type Levels = Record<string, Level | null>;

interface Props {
  map: ProvinceMap;
  communes: MapCommune[] | undefined;
  provinceLevels: Levels;
  communeLevels: Levels;
  zoom: Zoom;
  province: string | null;
  selected: CommuneDetail | undefined;
  hovered: string | null;
  onProvince: (code: string) => void;
  onCommune: (code: string) => void;
}

/** One map, three distances. Centre and width are separate springs that keep their speed,
 *  so a new target half way through bends the path instead of restarting it. */
export function MapCanvas({ map, communes, provinceLevels, communeLevels, zoom, province, selected, hovered, onProvince, onCommune }: Props) {
  const { t } = useLanguage();
  const reduce = useReducedMotion();
  const svg = useRef<SVGSVGElement>(null);
  const pin = useRef<SVGGElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const cx = useMotionValue(map.width / 2);
  const cy = useMotionValue(map.height / 2);
  const lw = useMotionValue(Math.log(map.width * 1.1));
  const placed = useRef(false);

  useLayoutEffect(() => {
    const el = svg.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width: w, height: h } = e.contentRect;
      if (w > 0 && h > 0) setSize({ w, h });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const shape = map.provinces.find((p) => p.code === province);
  const commune = communes?.find((c) => c.code === selected?.code);
  let box: Box = { cx: map.width / 2, cy: map.height / 2, w: map.width, h: map.height };
  let pad = 1.04;
  if (zoom !== 'country' && shape) {
    box = boxOf(`p${shape.code}`, shape.path);
    pad = 1.14;
  }
  if (zoom === 'commune' && commune) {
    const own = commune.path ? boxOf(`c${commune.code}`, commune.path) : { cx: commune.x, cy: commune.y, w: 10, h: 10 };
    box = { ...own, w: Math.max(own.w, 8), h: Math.max(own.h, 8) };
    pad = 2.6;
  }
  const width = size ? Math.max(box.w, (box.h * size.w) / size.h) * pad : 0;

  // Draw: runs on every animation frame, straight to the SVG, without a React render.
  useEffect(() => {
    if (!size) return;
    const draw = () => {
      const w = Math.exp(lw.get());
      const h = (w * size.h) / size.w;
      svg.current?.setAttribute('viewBox', `${cx.get() - w / 2} ${cy.get() - h / 2} ${w} ${h}`);
      // The pin and its label keep their size on screen.
      pin.current?.setAttribute('transform', `translate(${pin.current.dataset.x} ${pin.current.dataset.y}) scale(${w / size.w})`);
    };
    draw();
    const off = [cx, cy, lw].map((v) => v.on('change', draw));
    return () => off.forEach((f) => f());
  }, [cx, cy, lw, size, selected, zoom]);

  useEffect(() => {
    if (!size || !width) return;
    const to: [typeof cx, number][] = [[cx, box.cx], [cy, box.cy], [lw, Math.log(width)]];
    if (!placed.current || reduce) {
      placed.current = true;
      to.forEach(([v, n]) => v.jump(n));
      return;
    }
    const runs = to.map(([v, n]) => animate(v, n, { type: 'spring', bounce: 0, duration: 0.75, velocity: v.getVelocity() }));
    return () => runs.forEach((r) => r.stop());
  }, [cx, cy, lw, size, width, box.cx, box.cy, reduce]);

  const onClick = (e: MouseEvent) => {
    const el = (e.target as Element).closest<SVGElement>('[data-c],[data-p]');
    if (el?.dataset.c) onCommune(el.dataset.c);
    else if (el?.dataset.p) onProvince(el.dataset.p);
  };

  const inside = zoom !== 'country' ? province : null;
  const right = selected ? selected.x < box.cx + width * 0.12 : true;
  return (
    // The list beside the map does everything the map does, with the keyboard and a screen reader.
    <svg ref={svg} className={s.map} viewBox={`0 0 ${map.width} ${map.height}`} onClick={onClick} aria-hidden="true" data-zoom={zoom}>
      <defs>
        <pattern id="map-missing" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="var(--map-none)" />
          <rect width="2" height="6" fill="var(--map-none2)" />
        </pattern>
      </defs>
      <Provinces provinces={map.provinces} levels={provinceLevels} inside={inside} hovered={hovered} />
      <AnimatePresence>
        {inside && communes && (
          <motion.g key={inside} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.3 }}>
            <Communes communes={communes} levels={communeLevels} hovered={hovered} />
          </motion.g>
        )}
      </AnimatePresence>
      {inside && shape && <path d={shape.path} className={s.outline} />}
      {inside && commune?.path && <path d={commune.path} className={s.chosen} />}
      {selected && (
        <g ref={pin} data-x={selected.x} data-y={selected.y} className={s.pin}>
          <circle r="7" />
          <text x={right ? 13 : -13} y="5" textAnchor={right ? 'start' : 'end'}>{t.pick(selected)}</text>
        </g>
      )}
    </svg>
  );
}

const fillOf = (l: Level | null | undefined) => (l ? `var(--map-${l})` : 'url(#map-missing)');

const Provinces = memo(function Provinces({ provinces, levels, inside, hovered }: { provinces: MapProvince[]; levels: Levels; inside: string | null; hovered: string | null }) {
  return provinces.map((p) => (
    <path key={p.code} data-p={p.code} d={p.path} className={s.area} data-hover={hovered === p.code || undefined} style={{ fill: inside ? 'var(--c-map)' : fillOf(levels[p.code]) }} />
  ));
});

const Communes = memo(function Communes({ communes, levels, hovered }: { communes: MapCommune[]; levels: Levels; hovered: string | null }) {
  return communes.map((c) =>
    c.path ? (
      <path key={c.code} data-c={c.code} d={c.path} className={s.area} data-hover={hovered === c.code || undefined} style={{ fill: fillOf(levels[c.code]) }} />
    ) : (
      <circle key={c.code} data-c={c.code} cx={c.x} cy={c.y} r="1.8" className={`${s.area} ${s.approx}`} data-hover={hovered === c.code || undefined} style={{ fill: fillOf(levels[c.code]) }} />
    ),
  );
});
