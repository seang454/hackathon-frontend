import { Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Commune, CommuneDetail, District, MapCommune, MapProvince, Province, Reading } from '../contracts/api.types';

// Shape of data/data.json (built for the Vite prototype; rows are compact arrays).
interface RawProvince { c: string; kh: string; en: string; api: string; pop?: number; nc: number; d: string }
type RawDistrict = [string, string, string];
type RawCommune = [string, string, string, number, number, number, number, number | boolean, string?];
interface RawNow {
  t: number; fl: number; hi: number; rain: number; hum: number; wind: number; gust: number; dir: string; cloud: number;
  cond: string; upd: string; pm25?: number; pm10?: number; epa?: number; uv?: number;
}
interface RawData {
  box: [number, number];
  snapshot: { weather: string; aqi: string; uv: string };
  provinces: RawProvince[];
  districts: RawDistrict[];
  communes: RawCommune[];
  now: Record<string, RawNow>;
}

/** Loads data/data.json once and answers lookups. This is the only place that knows the file format. */
@Injectable()
export class DataStore implements OnModuleInit {
  private readonly log = new Logger(DataStore.name);
  private raw!: RawData;
  private provinces: Province[] = [];
  private provinceApiName = new Map<string, string>();
  private districts: District[] = [];
  private communes: (Commune & { path: string | null })[] = [];
  private communeBy = new Map<string, Commune & { path: string | null }>();

  onModuleInit() {
    const file = process.env.WFC_DATA_FILE ?? join(process.cwd(), 'data', 'data.json');
    this.raw = JSON.parse(readFileSync(file, 'utf8')) as RawData;
    this.provinces = this.raw.provinces.map((p) => ({ code: p.c, kh: p.kh, en: p.en, population: p.pop ?? null, communeCount: p.nc }));
    this.raw.provinces.forEach((p) => this.provinceApiName.set(p.c, p.api));
    this.districts = this.raw.districts.map(([code, kh, en]) => ({ code, kh, en, provinceCode: code.slice(0, 2) }));
    this.communes = this.raw.communes.map(([code, kh, en, lat, lon, x, y, ap, d]) => ({
      code, kh, en, lat, lon, x, y, approximate: Boolean(ap), districtCode: code.slice(0, 4), provinceCode: code.slice(0, 2), path: d ?? null,
    }));
    this.communes.forEach((c) => this.communeBy.set(c.code, c));
    this.log.log(`Loaded ${this.provinces.length} provinces, ${this.districts.length} districts, ${this.communes.length} communes from ${file}`);
  }

  get mapSize() { return { width: this.raw.box[0], height: this.raw.box[1] }; }
  get snapshotDate() { return this.raw.snapshot; }

  listProvinces(): Province[] { return this.provinces; }
  province(code: string): Province {
    const p = this.provinces.find((x) => x.code === code);
    if (!p) throw new NotFoundException(`No province with code ${code}`);
    return p;
  }
  districtsOf(provinceCode?: string): District[] {
    return provinceCode ? this.districts.filter((d) => d.provinceCode === provinceCode) : this.districts;
  }
  district(code: string): District {
    const d = this.districts.find((x) => x.code === code);
    if (!d) throw new NotFoundException(`No district with code ${code}`);
    return d;
  }
  communesOf(filter: { district?: string; province?: string }): Commune[] {
    return this.communes
      .filter((c) => (!filter.district || c.districtCode === filter.district) && (!filter.province || c.provinceCode === filter.province))
      .map(strip);
  }
  commune(code: string): CommuneDetail {
    const c = this.communeBy.get(code);
    if (!c) throw new NotFoundException(`No commune with code ${code}`);
    const d = this.districts.find((x) => x.code === c.districtCode);
    const p = this.province(c.provinceCode);
    return { ...strip(c), district: d ? { kh: d.kh, en: d.en } : { kh: '', en: '' }, province: { kh: p.kh, en: p.en } };
  }
  /** Khmer or English name search: names that start with the query first, then names that contain it. */
  search(q: string, limit: number): CommuneDetail[] {
    const raw = q.trim();
    if (!raw) return [];
    const low = raw.toLowerCase();
    const hit = (c: Commune, f: (a: string, b: string) => boolean) => f(c.kh, raw) || f(c.en.toLowerCase(), low);
    const starts = this.communes.filter((c) => hit(c, (a, b) => a.startsWith(b)));
    const rest = this.communes.filter((c) => !starts.includes(c) && hit(c, (a, b) => a.includes(b)));
    return [...starts, ...rest].slice(0, limit).map((c) => this.commune(c.code));
  }

  mapProvinces(): MapProvince[] {
    return this.raw.provinces.map((p) => ({ code: p.c, kh: p.kh, en: p.en, path: p.d }));
  }
  mapCommunes(provinceCode: string): MapCommune[] {
    this.province(provinceCode);
    return this.communes
      .filter((c) => c.provinceCode === provinceCode)
      .map((c) => ({ code: c.code, kh: c.kh, en: c.en, path: c.path, x: c.x, y: c.y, approximate: c.approximate }));
  }

  readings(): Record<string, Reading> {
    const out: Record<string, Reading> = {};
    for (const [code, n] of Object.entries(this.raw.now)) {
      out[code] = {
        tempC: n.t, feelsLikeC: n.fl, heatIndexC: n.hi, rainMm: n.rain, humidity: n.hum, windKmh: n.wind, gustKmh: n.gust,
        windDir: n.dir, cloud: n.cloud, condition: n.cond, updated: n.upd,
        pm25: n.pm25 ?? null, pm10: n.pm10 ?? null, usEpaIndex: n.epa ?? null, uv: n.uv ?? null,
      };
    }
    return out;
  }
  /** Latest `updated` time in the snapshot, e.g. 2026-12-10T16:15:00. */
  readingsAsOf(): string {
    return Object.values(this.raw.now).map((n) => n.upd).sort().at(-1) ?? '';
  }
  /** Raw fields used by the duplicate-reading check. */
  rawNow() { return this.raw.now; }
  provinceApiNames() { return this.provinceApiName; }
  approximateCount() { return this.communes.filter((c) => c.approximate).length; }
}

function strip<T extends { path: string | null }>(c: T): Omit<T, 'path'> {
  const { path: _path, ...rest } = c;
  return rest;
}
