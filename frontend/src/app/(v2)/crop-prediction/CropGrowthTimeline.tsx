'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { DURATION_BASE, MOTION_EASE } from '@/components/motion';
import { useLanguage } from '@/providers/LanguageProvider';

type StageId = 'plant' | 'flower' | 'harvest';

interface CropGrowthTimelineProps {
  /** ISO date string YYYY-MM-DD, or null when showing empty preview. */
  plantingDate: string | null;
  flowerDays: number;
  harvestDays: number;
  cropLabel?: string;
}

const DAY_MS = 86_400_000;

/** Evaluates a smooth S-curve Y value (within SVG viewBox 600x180) at x in [0, 600]. */
function curveYAt(x: number, flowerX: number): number {
  const t = Math.max(0, Math.min(1, x / 600));
  const f = Math.max(0.22, Math.min(0.82, flowerX / 600));
  // Piecewise smooth easing from y=144 (seedling) -> y=78 (flowering) -> y=34 (ripe)
  if (t <= f) {
    const u = t / f;
    const ease = u * u * (3 - 2 * u);
    return 144 - ease * (144 - 78);
  }
  const u = (t - f) / (1 - f);
  const ease = 1 - Math.pow(1 - u, 2);
  return 78 - ease * (78 - 34);
}

/**
 * Data-driven Crop Growth Timeline Graph.
 * Plots 0 -> flowerDays -> harvestDays proportionally, marks "Today" progress,
 * and offers interactive hover/tap farmer tips per stage.
 */
export function CropGrowthTimeline({
  plantingDate,
  flowerDays,
  harvestDays,
  cropLabel,
}: CropGrowthTimelineProps) {
  const { t, lang } = useLanguage();
  const reduce = useReducedMotion();
  const uid = useId().replace(/:/g, '');

  const safeHarvest = Math.max(20, harvestDays);
  const safeFlower = Math.max(10, Math.min(safeHarvest - 8, flowerDays));
  const flowerRatio = Math.max(0.22, Math.min(0.82, safeFlower / safeHarvest));
  const flowerPct = flowerRatio * 100;
  const flowerX = flowerRatio * 600;

  const plantingMs = useMemo(() => {
    if (!plantingDate) return null;
    const parsed = Date.parse(`${plantingDate}T00:00:00Z`);
    return Number.isNaN(parsed) ? null : parsed;
  }, [plantingDate]);

  // Compute today's UTC midnight from local date so progress stays accurate for Cambodia local day
  const daysElapsed = useMemo(() => {
    if (plantingMs === null) return null;
    const now = new Date();
    const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.floor((todayUtc - plantingMs) / DAY_MS);
  }, [plantingMs]);

  const progressRatio = useMemo(() => {
    if (daysElapsed === null) return 0;
    if (daysElapsed <= 0) return 0;
    if (daysElapsed >= safeHarvest) return 1;
    return daysElapsed / safeHarvest;
  }, [daysElapsed, safeHarvest]);

  const defaultStage: StageId = useMemo(() => {
    if (daysElapsed === null || daysElapsed < safeFlower * 0.7) return 'plant';
    if (daysElapsed < safeHarvest * 0.85) return 'flower';
    return 'harvest';
  }, [daysElapsed, safeFlower, safeHarvest]);

  const [activeStage, setActiveStage] = useState<StageId>(defaultStage);
  useEffect(() => {
    setActiveStage(defaultStage);
  }, [defaultStage]);

  const dateFmt = useMemo(
    () =>
      new Intl.DateTimeFormat(lang === 'kh' ? 'km-KH-u-nu-khmr' : 'en-GB', {
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
      }),
    [lang],
  );

  const stages: Array<{
    id: StageId;
    title: string;
    days: number;
    dateText: string | null;
    tip: string;
    accentColor: string;
  }> = [
    {
      id: 'plant',
      title: t.L('Plant', 'ដាំដុះ'),
      days: 0,
      dateText: plantingMs !== null ? dateFmt.format(plantingMs) : null,
      tip: t.L(
        'Keep soil moist but not flooded for the first 2 weeks so young roots establish evenly.',
        'រក្សាសំណើមដីឱ្យល្មម កុំឱ្យលិចទឹកខ្លាំងក្នុង ២ សប្ដាហ៍ដំបូង ដើម្បីឱ្យឫសដំណាំចាក់បានស្មើល្អ។',
      ),
      accentColor: '#3B968C',
    },
    {
      id: 'flower',
      title: t.L('Flowering', 'ចេញផ្កា'),
      days: safeFlower,
      dateText: plantingMs !== null ? dateFmt.format(plantingMs + safeFlower * DAY_MS) : null,
      tip: t.L(
        'Most water-sensitive stage — avoid dry spells and skip spraying during peak flowering.',
        'ដំណាក់កាលត្រូវការទឹកច្រើនបំផុត — កុំឱ្យដីស្ងួតខ្វះទឹក និងជៀសវាងបាញ់ថ្នាំពេលដំណាំកំពុងចេញផ្កាខ្លាំង។',
      ),
      accentColor: '#1E7E5A',
    },
    {
      id: 'harvest',
      title: t.L('Harvest', 'ប្រមូលផល'),
      days: safeHarvest,
      dateText: plantingMs !== null ? dateFmt.format(plantingMs + safeHarvest * DAY_MS) : null,
      tip: t.L(
        'Drain excess water 10–14 days before harvest and watch for dry, sunny days to dry grain.',
        'បង្ហូរទឹកចេញ ១០–១៤ ថ្ងៃមុនប្រមូលផល រួចតាមដានថ្ងៃក្ដៅស្ងួតដើម្បីប្រមូល និងហាលកសិផលឱ្យបានល្អ។',
      ),
      accentColor: '#C98A22',
    },
  ];

  // Smooth SVG growth path sampled cleanly across 0 -> flowerX -> 600
  const { linePath, areaPath } = useMemo(() => {
    const pts: Array<[number, number]> = [];
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * 600;
      pts.push([Number(x.toFixed(1)), Number(curveYAt(x, flowerX).toFixed(1))]);
    }
    const line = pts.map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');
    const area = `${line} L 600 176 L 0 176 Z`;
    return { linePath: line, areaPath: area };
  }, [flowerX]);

  const progressX = progressRatio * 600;
  const progressY = curveYAt(progressX, flowerX);
  const progressPct = progressRatio * 100;

  // Status pill copy
  const statusPill = useMemo(() => {
    if (daysElapsed === null) {
      return {
        label: t.L(`${t.num(safeHarvest)}-day cycle`, `វដ្ដដំណាំ ${t.num(safeHarvest)} ថ្ងៃ`),
        tone: 'neutral' as const,
      };
    }
    if (daysElapsed < 0) {
      const until = Math.abs(daysElapsed);
      return {
        label: t.L(
          `Starts in ${t.num(until)} ${until === 1 ? 'day' : 'days'}`,
          `ចាប់ផ្ដើមក្នុង ${t.num(until)} ថ្ងៃ`,
        ),
        tone: 'upcoming' as const,
      };
    }
    if (daysElapsed >= safeHarvest) {
      return {
        label: t.L('Usual harvest time reached', 'ដល់ពេលប្រមូលផលធម្មតា'),
        tone: 'done' as const,
      };
    }
    return {
      label: t.L(
        `Today • Day ${t.num(daysElapsed)} of ${t.num(safeHarvest)}`,
        `ថ្ងៃនេះ • ថ្ងៃទី ${t.num(daysElapsed)} / ${t.num(safeHarvest)}`,
      ),
      tone: 'active' as const,
    };
  }, [daysElapsed, safeHarvest, t]);

  const activeStageObj = stages.find((s) => s.id === activeStage) ?? stages[0];
  const isInProgress = daysElapsed !== null && daysElapsed > 0 && daysElapsed < safeHarvest;
  const clampedMarkerPct = Math.max(12, Math.min(88, progressPct));

  // Highlight band x-bounds for active stage
  const stageBand =
    activeStage === 'plant'
      ? { x: 0, w: flowerX * 0.55 }
      : activeStage === 'flower'
        ? { x: flowerX * 0.55, w: 600 - flowerX * 0.55 - (600 - flowerX) * 0.45 }
        : { x: 600 - (600 - flowerX) * 0.45, w: (600 - flowerX) * 0.45 };

  return (
    <figure className="mt-5">
      {/* Header strip: Title + Live Today Status Pill */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] font-medium leading-relaxed text-fg2">
          {cropLabel
            ? t.L(`Growth timeline · ${cropLabel}`, `កាលវិភាគលូតលាស់ · ${cropLabel}`)
            : t.L('Crop growth timeline', 'កាលវិភាគលូតលាស់ដំណាំ')}
        </p>
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium leading-relaxed tabular-nums"
          style={{
            background:
              statusPill.tone === 'done'
                ? 'var(--lvb-yellow)'
                : statusPill.tone === 'active'
                  ? 'var(--lvb-green)'
                  : 'var(--c-well)',
            color:
              statusPill.tone === 'done'
                ? 'var(--lvc-yellow)'
                : statusPill.tone === 'active'
                  ? 'var(--lvc-green)'
                  : 'var(--c-fg2)',
          }}
        >
          {statusPill.tone === 'active' && (
            <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
          )}
          {statusPill.label}
        </span>
      </div>

      {/* Rounded-2xl Data-Driven SVG Growth Canvas */}
      <div className="relative overflow-hidden rounded-2xl border border-hair bg-well/70">
        {/* Floating "Today" badge positioned cleanly at current progress */}
        {isInProgress && (
          <div
            className="pointer-events-none absolute top-2.5 z-10 -translate-x-1/2"
            style={{ left: `${clampedMarkerPct}%` }}
          >
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-accent/30 bg-surface/95 px-2.5 py-0.5 text-[11px] font-medium leading-relaxed text-accent shadow-xs tabular-nums">
              {t.L(`Today • Day ${t.num(daysElapsed)}`, `ថ្ងៃនេះ • ថ្ងៃទី ${t.num(daysElapsed)}`)}
            </span>
          </div>
        )}

        <svg
          viewBox="0 0 600 176"
          preserveAspectRatio="none"
          role="img"
          aria-label={t.L(
            `Crop growth timeline from day 0 to day ${safeHarvest}, flowering at day ${safeFlower}`,
            `ក្រាហ្វលូតលាស់ដំណាំពីថ្ងៃទី ០ ដល់ថ្ងៃទី ${safeHarvest} ចេញផ្កានៅថ្ងៃទី ${safeFlower}`,
          )}
          className="block h-[156px] w-full sm:h-[172px]"
        >
          <defs>
            {/* 3-phase agricultural gradient: Seedling sage -> Flowering emerald -> Ripening golden amber */}
            <linearGradient id={`growth-fill-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#66B0A6" stopOpacity="0.42" />
              <stop offset={`${flowerPct.toFixed(1)}%`} stopColor="#1F855E" stopOpacity="0.46" />
              <stop offset="100%" stopColor="#D69528" stopOpacity="0.52" />
            </linearGradient>

            <linearGradient id={`growth-stroke-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3B968C" />
              <stop offset={`${flowerPct.toFixed(1)}%`} stopColor="#1B7855" />
              <stop offset="100%" stopColor="#C98A22" />
            </linearGradient>

            <linearGradient id={`growth-muted-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#66B0A6" stopOpacity="0.16" />
              <stop offset={`${flowerPct.toFixed(1)}%`} stopColor="#1F855E" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#D69528" stopOpacity="0.18" />
            </linearGradient>

            <clipPath id={`progress-clip-${uid}`}>
              <motion.rect
                x="0"
                y="0"
                height="176"
                initial={reduce ? false : { width: 0 }}
                animate={{ width: plantingMs !== null ? progressX : 600 }}
                transition={reduce ? { duration: 0 } : { duration: DURATION_BASE * 2, ease: MOTION_EASE }}
              />
            </clipPath>
          </defs>

          {/* Subtle active stage highlight band */}
          <rect
            x={stageBand.x}
            y="0"
            width={stageBand.w}
            height="176"
            fill={activeStageObj.accentColor}
            fillOpacity="0.06"
          />

          {/* Subtle horizontal elevation guides */}
          <line x1="0" y1="60" x2="600" y2="60" stroke="currentColor" strokeOpacity="0.06" strokeDasharray="3 5" />
          <line x1="0" y1="110" x2="600" y2="110" stroke="currentColor" strokeOpacity="0.06" strokeDasharray="3 5" />

          {/* Calm terraced field soil horizon at bottom */}
          <path
            d="M 0 156 Q 160 150, 320 155 T 600 151 L 600 176 L 0 176 Z"
            fill="#6B9E9A"
            fillOpacity="0.18"
          />

          {/* Full upcoming cycle (softly muted) */}
          <path d={areaPath} fill={`url(#growth-muted-${uid})`} />
          <path
            d={linePath}
            fill="none"
            stroke={`url(#growth-stroke-${uid})`}
            strokeOpacity="0.35"
            strokeWidth="2"
            strokeDasharray="4 4"
          />

          {/* Completed growth fill + crisp top stroke */}
          <g clipPath={`url(#progress-clip-${uid})`}>
            <path d={areaPath} fill={`url(#growth-fill-${uid})`} />
            <path
              d={linePath}
              fill="none"
              stroke={`url(#growth-stroke-${uid})`}
              strokeWidth="2.75"
              strokeLinecap="round"
            />
          </g>

          {/* Proportional Flowering milestone hairline */}
          <line
            x1={flowerX}
            y1="26"
            x2={flowerX}
            y2="168"
            stroke="#1E7E5A"
            strokeOpacity={activeStage === 'flower' ? '0.45' : '0.22'}
            strokeWidth="1"
            strokeDasharray="3 4"
          />

          {/* Botanical Stage 1: Seedling Sprout (near start) */}
          <g
            transform="translate(36, 138)"
            opacity={activeStage === 'plant' ? 1 : 0.72}
            className="cursor-pointer transition-opacity duration-150"
            onClick={() => setActiveStage('plant')}
            onMouseEnter={() => setActiveStage('plant')}
          >
            <path d="M 0 14 L 0 -6" stroke="#2D8076" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M 0 2 C -9 -1, -13 -9, -4 -11 C -1 -11, 0 -5, 0 2 Z" fill="#4BA398" />
            <path d="M 0 -2 C 9 -5, 13 -13, 4 -14 C 1 -14, 0 -8, 0 -2 Z" fill="#2D8076" />
          </g>

          {/* Botanical Stage 2: Flowering Rice Stalk (at exact proportional flowerX) */}
          <g
            transform={`translate(${flowerX.toFixed(1)}, ${(curveYAt(flowerX, flowerX) + 8).toFixed(1)})`}
            opacity={activeStage === 'flower' ? 1 : 0.76}
            className="cursor-pointer transition-opacity duration-150"
            onClick={() => setActiveStage('flower')}
            onMouseEnter={() => setActiveStage('flower')}
          >
            <path d="M 0 36 C 0 18, 2 2, 0 -16" stroke="#1B7855" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            <path d="M 0 18 C -14 12, -18 2, -9 -1 C -3 -2, -1 8, 0 18 Z" fill="#2B946B" />
            <path d="M 0 10 C 14 4, 18 -6, 9 -8 C 3 -9, 1 1, 0 10 Z" fill="#1B7855" />
            <circle cx="-3" cy="-16" r="2.2" fill="#82D4AE" />
            <circle cx="2" cy="-20" r="2.2" fill="#A6E6C6" />
            <circle cx="5" cy="-14" r="2" fill="#82D4AE" />
          </g>

          {/* Botanical Stage 3: Ripe Golden Panicle (near harvest) */}
          <g
            transform="translate(562, 54)"
            opacity={activeStage === 'harvest' ? 1 : 0.76}
            className="cursor-pointer transition-opacity duration-150"
            onClick={() => setActiveStage('harvest')}
            onMouseEnter={() => setActiveStage('harvest')}
          >
            <path d="M 0 56 C 0 34, -2 12, -10 -4" stroke="#B57B1C" strokeWidth="2.3" strokeLinecap="round" fill="none" />
            <path d="M -2 30 C 12 24, 15 15, 7 12 C 2 11, 0 20, -2 30 Z" fill="#D49B35" />
            {/* Drooping golden grain panicle */}
            <ellipse cx="-12" cy="-5" rx="3.2" ry="5.5" transform="rotate(-25 -12 -5)" fill="#E0A83B" />
            <ellipse cx="-18" cy="1" rx="3" ry="5" transform="rotate(-40 -18 1)" fill="#C98A22" />
            <ellipse cx="-22" cy="8" rx="2.8" ry="4.5" transform="rotate(-55 -22 8)" fill="#E0A83B" />
            <ellipse cx="-8" cy="3" rx="2.8" ry="4.8" transform="rotate(-20 -8 3)" fill="#C98A22" />
          </g>

          {/* Live "Today" Vertical Hairline + Dot */}
          {isInProgress && (
            <g>
              <line
                x1={progressX}
                y1="26"
                x2={progressX}
                y2="170"
                stroke="var(--c-accent)"
                strokeWidth="1.5"
              />
              <circle cx={progressX} cy={progressY} r="6.5" fill="var(--c-accent)" fillOpacity="0.2" />
              <circle cx={progressX} cy={progressY} r="3.8" fill="var(--c-card)" stroke="var(--c-accent)" strokeWidth="2.2" />
            </g>
          )}
        </svg>

        {/* Bottom thin proportional progress bar */}
        <div className="h-1 w-full bg-surface/60">
          <motion.div
            className="h-full rounded-r-full"
            style={{
              background: 'linear-gradient(90deg, #3B968C 0%, #1E7E5A 55%, #C98A22 100%)',
            }}
            initial={reduce ? false : { width: '0%' }}
            animate={{ width: plantingMs !== null ? `${progressPct}%` : '100%' }}
            transition={reduce ? { duration: 0 } : { duration: DURATION_BASE * 2, ease: MOTION_EASE }}
          />
        </div>
      </div>

      {/* Interactive 3-Stage Milestones Row (Plant / Flowering / Harvest) */}
      <figcaption className="mt-3">
        {/* Proportional tick indicators on desktop */}
        <div className="relative mb-1.5 hidden h-2 sm:block" aria-hidden="true">
          <span className="absolute left-0 top-0 h-2 w-0.5 rounded-full bg-[#3B968C]" />
          <span
            className="absolute top-0 h-2 w-0.5 -translate-x-1/2 rounded-full bg-[#1E7E5A]"
            style={{ left: `${flowerPct}%` }}
          />
          <span className="absolute right-0 top-0 h-2 w-0.5 rounded-full bg-[#C98A22]" />
        </div>

        <ol className="grid grid-cols-3 gap-2">
          {stages.map((stage) => {
            const selected = activeStage === stage.id;
            return (
              <li key={stage.id}>
                <button
                  type="button"
                  onClick={() => setActiveStage(stage.id)}
                  onMouseEnter={() => setActiveStage(stage.id)}
                  aria-pressed={selected}
                  className={`v2-press flex w-full flex-col items-start rounded-2xl border px-3 py-2.5 text-left transition-colors duration-150 ${
                    selected
                      ? 'border-accent/40 bg-surface shadow-xs'
                      : 'border-hair bg-well/60 hover:bg-well'
                  }`}
                >
                  <div className="flex w-full flex-wrap items-center justify-between gap-1">
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold leading-relaxed text-fg">
                      <span
                        aria-hidden="true"
                        className="size-2 shrink-0 rounded-full"
                        style={{ backgroundColor: stage.accentColor }}
                      />
                      {stage.title}
                    </span>
                    <span className="rounded-full bg-well px-2 py-0.5 text-[11px] font-medium leading-relaxed text-fg2 tabular-nums">
                      {t.L(`Day ${t.num(stage.days)}`, `ថ្ងៃទី ${t.num(stage.days)}`)}
                    </span>
                  </div>
                  {stage.dateText && (
                    <span className="mt-1 text-[12.5px] font-medium leading-relaxed text-fg2 tabular-nums">
                      {stage.dateText}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>

        {/* Interactive Stage Tip Strip */}
        <div
          aria-live="polite"
          className="mt-2.5 flex items-start gap-2.5 rounded-2xl border border-hair bg-well/70 px-3.5 py-2.5 text-[13px] leading-relaxed text-fg transition-colors duration-150"
        >
          <span
            aria-hidden="true"
            className="mt-1.5 size-2 shrink-0 rounded-full"
            style={{ backgroundColor: activeStageObj.accentColor }}
          />
          <p className="min-w-0 flex-1">
            <span className="font-semibold text-fg">{activeStageObj.title}:</span>{' '}
            <span className="text-fg2">{activeStageObj.tip}</span>
          </p>
        </div>
      </figcaption>
    </figure>
  );
}
