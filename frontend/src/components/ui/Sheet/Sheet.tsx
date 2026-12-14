'use client';
import { useCallback, useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type AnimationPlaybackControls } from 'motion/react';
import { useLanguage } from '@/providers/LanguageProvider';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { IconClose } from '@/components/ui/Icons';

/** Where a flick would come to rest, in px, for a release velocity in px/s. */
const project = (v: number, rate = 0.99) => ((v / 1000) * rate) / (1 - rate);

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

/** Bottom sheet on phones (drag it, flick it, catch it mid-flight), centred panel on larger screens.
 *  One value, `p` (0 closed, 1 open), drives everything, so every movement starts from where the sheet is now.
 *  Built on <dialog>: focus stays inside, Escape closes, and focus returns to the button that opened it. */
export function Sheet({ open, onClose, title, children }: Props) {
  const { t } = useLanguage();
  const reduce = useReducedMotion();
  const wide = useMediaQuery('(min-width: 768px)');
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const run = useRef<AnimationPlaybackControls | null>(null);
  const drag = useRef<{ id: number; y0: number; p0: number; h: number; trail: { y: number; t: number }[] } | null>(null);
  const [mounted, setMounted] = useState(open);
  const p = useMotionValue(0);

  const scrim = useTransform(p, (v) => Math.min(1, Math.max(0, v)));
  const y = useTransform(p, (v) => (reduce ? 0 : wide ? (1 - v) * 22 : (1 - v) * (panel.current?.offsetHeight ?? 600)));
  const scale = useTransform(p, (v) => (reduce || !wide ? 1 : 0.965 + 0.035 * v));
  const opacity = useTransform(p, (v) => (reduce || wide ? Math.min(1, Math.max(0, v)) : 1));

  const settle = useCallback(
    (to: 0 | 1, velocity = 0) => {
      run.current?.stop();
      run.current = animate(p, to, {
        ...(reduce ? { duration: 0.15, ease: 'linear' as const } : { type: 'spring' as const, bounce: velocity && to ? 0.18 : 0, duration: 0.38, velocity }),
        onComplete: () => {
          if (to === 0) {
            dialog.current?.close();
            setMounted(false);
          }
        },
      });
    },
    [p, reduce],
  );

  if (open && !mounted) setMounted(true);

  useEffect(() => {
    if (!mounted) return;
    const d = dialog.current;
    if (!open) {
      settle(0);
      return;
    }
    if (d && !d.open) {
      d.showModal();
      if (matchMedia('(min-width: 768px)').matches) d.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    }
    document.documentElement.style.overflow = 'hidden';
    settle(1);
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [open, mounted, settle]);

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (wide || (e.target as Element).closest('button') || !panel.current) return;
    run.current?.stop(); // catch it wherever it is, even while closing
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, y0: e.clientY, p0: p.get(), h: panel.current.offsetHeight, trail: [{ y: e.clientY, t: e.timeStamp }] };
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const next = d.p0 - (e.clientY - d.y0) / d.h;
    const over = (next - 1) * d.h;
    p.set(over > 0 ? 1 + (over * 0.4) / (1 + over / 90) / d.h : next); // resist past the top
    d.trail.push({ y: e.clientY, t: e.timeStamp });
    if (d.trail.length > 6) d.trail.shift();
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const first = d.trail[0];
    const last = d.trail[d.trail.length - 1];
    const still = e.timeStamp - last.t > 80;
    const v = still || last.t === first.t ? 0 : ((last.y - first.y) / (last.t - first.t)) * 1000;
    const closing = !open || (1 - p.get()) * d.h + project(v) > d.h * 0.45;
    settle(closing ? 0 : 1, -v / d.h);
    if (closing && open) onClose();
  };

  if (!mounted) return null;
  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-clip bg-transparent p-0 text-fg backdrop:bg-transparent"
    >
      <motion.div className="absolute inset-0 bg-[#06141b]/55" style={{ opacity: scrim }} onClick={onClose} />
      <div className="pointer-events-none absolute inset-0 flex items-end justify-center md:items-center md:p-6">
        <motion.div
          ref={panel}
          style={{ y, scale, opacity }}
          className="v2-glass v2-sheet pointer-events-auto relative flex max-h-[86dvh] w-full flex-col rounded-t-[26px] md:max-h-[80dvh] md:max-w-[520px] md:rounded-[24px]"
        >
          <div onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} className="shrink-0 cursor-grab touch-none px-5 pt-2.5 active:cursor-grabbing md:cursor-default md:pt-4">
            <span aria-hidden="true" className="mx-auto block h-[5px] w-10 rounded-full bg-fg2/45 md:hidden" />
            <div className="flex items-center justify-between gap-3 pb-2">
              <h2 id={titleId} className="text-[18px] font-semibold leading-relaxed">{title}</h2>
              <button type="button" onClick={onClose} aria-label={t.L('Close', 'បិទ')} className="v2-press -mr-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-fg/10">
                <IconClose size={20} />
              </button>
            </div>
          </div>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-[max(24px,env(safe-area-inset-bottom))]">{children}</div>
        </motion.div>
      </div>
    </dialog>
  );
}
