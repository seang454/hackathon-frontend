import { repository } from '@/lib/api/repository';

/** Boundary paths in this dataset use absolute M/L/Z commands with comma-separated coordinates. */
function containsPoint(path: string, x: number, y: number) {
  let winding = 0;
  for (const ring of path.split('Z')) {
    if (!ring.startsWith('M')) continue;
    const points = ring.slice(1).split('L').map((point) => point.split(',').map(Number));
    for (let i = 0; i < points.length; i++) {
      const [ax, ay] = points[i];
      const [bx, by] = points[(i + 1) % points.length];
      const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
      if (Math.abs(cross) < 1e-8 && x >= Math.min(ax, bx) && x <= Math.max(ax, bx)
        && y >= Math.min(ay, by) && y <= Math.max(ay, by)) return true;
      if (ay <= y && by > y && cross > 0) winding++;
      if (ay > y && by <= y && cross < 0) winding--;
    }
  }
  return winding !== 0;
}

/** Only map files are fetched. The device coordinates stay in the browser. */
export async function communeAtPosition(latitude: number, longitude: number): Promise<string | null> {
  const { data } = await repository.provinceMap();
  if (!data.projection) return null;
  const { west, north, xScale, yScale } = data.projection;
  const x = (longitude - west) * xScale;
  const y = (north - latitude) * yScale;
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x > data.width || y > data.height) return null;

  const provinces = data.provinces.filter(({ path }) => containsPoint(path, x, y));
  for (const province of provinces) {
    const { data: communes } = await repository.communeMap(province.code);
    const match = communes.find(({ path }) => path && containsPoint(path, x, y));
    if (match) return match.code;
  }
  return null;
}

export function detectCurrentCommune(): Promise<string | null> {
  if (!navigator.geolocation) return Promise.resolve(null);
  return new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 8000, maximumAge: 60_000 });
  }).then(({ coords }) => communeAtPosition(coords.latitude, coords.longitude)).catch(() => null);
}
