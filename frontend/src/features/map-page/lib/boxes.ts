export interface Box {
  cx: number;
  cy: number;
  w: number;
  h: number;
}

const cache = new Map<string, Box>();

/** Bounds of an SVG path made of absolute points. */
export function boxOf(key: string, path: string): Box {
  const hit = cache.get(key);
  if (hit) return hit;
  const n = (path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i + 1 < n.length; i += 2) {
    x0 = Math.min(x0, n[i]);
    x1 = Math.max(x1, n[i]);
    y0 = Math.min(y0, n[i + 1]);
    y1 = Math.max(y1, n[i + 1]);
  }
  const box = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
  cache.set(key, box);
  return box;
}
