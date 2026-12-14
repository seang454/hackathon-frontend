const SETTLE_MS = 4000; // wait this long after the page has fully loaded
const FRAMES = 60; // frames in one sample
const SLOW_FRAME_MS = 34; // under 30 frames a second
const PAUSE_MS = 2500; // between samples
const NEEDED = 3; // slow samples in a row
const MAX_SAMPLES = 12;

/** Turns the heavy effects off only when drawing is slow again and again during normal use.
 *  Loading time, hidden tabs and single hiccups never count, and nothing is remembered for the next visit. */
export function watchSmoothness(): () => void {
  const root = document.documentElement;
  if (root.dataset.perf === 'low' || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  let timer: ReturnType<typeof setTimeout>;
  let raf = 0;
  let slowInARow = 0;
  let samples = 0;
  let stopped = false;

  const later = (ms: number) => {
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    if (!stopped) timer = setTimeout(sample, ms);
  };
  const usable = () => document.visibilityState === 'visible' && document.hasFocus();

  function sample() {
    if (!usable()) return later(PAUSE_MS);
    const gaps: number[] = [];
    let last = 0;
    const step = (now: number) => {
      if (!usable()) return later(PAUSE_MS); // throw the sample away
      if (last) gaps.push(now - last);
      last = now;
      if (gaps.length < FRAMES) {
        raf = requestAnimationFrame(step);
        return;
      }
      // The median ignores single long frames, such as data arriving.
      const median = gaps.sort((a, b) => a - b)[FRAMES / 2];
      slowInARow = median > SLOW_FRAME_MS ? slowInARow + 1 : 0;
      if (slowInARow >= NEEDED) root.dataset.perf = 'low';
      else if (++samples < MAX_SAMPLES) later(PAUSE_MS);
    };
    raf = requestAnimationFrame(step);
  }

  const onHide = () => {
    slowInARow = 0;
    later(SETTLE_MS);
  };
  const begin = () => later(SETTLE_MS);
  document.addEventListener('visibilitychange', onHide);
  if (document.readyState === 'complete') begin();
  else addEventListener('load', begin, { once: true });

  return () => {
    stopped = true;
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    document.removeEventListener('visibilitychange', onHide);
    removeEventListener('load', begin);
  };
}
