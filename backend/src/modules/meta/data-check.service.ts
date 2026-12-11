import { Injectable } from '@nestjs/common';
import { DataStore } from '../../data/data-store.service';
import type { DataCheckItem } from '../../contracts/api.types';

const KD = '០១២៣៤៥៦៧៨៩';
const kn = (s: string | number) => String(s).replace(/\d/g, (d) => KD[Number(d)]);

/** Checks run on the open data before anyone is warned (port of DataCheck in the Vite prototype). */
@Injectable()
export class DataCheckService {
  constructor(private readonly store: DataStore) {}

  run(): DataCheckItem[] {
    const now = this.store.rawNow();
    const keys = ['t', 'fl', 'hi', 'rain', 'hum', 'wind', 'gust', 'dir', 'cloud', 'cond'] as const;
    const codes = Object.keys(now);
    const dup: [string, string][] = [];
    for (let i = 0; i < codes.length; i++)
      for (let j = i + 1; j < codes.length; j++)
        if (keys.every((k) => now[codes[i]][k] === now[codes[j]][k])) dup.push([codes[i], codes[j]]);

    const P = (c: string) => this.store.province(c);
    const items: DataCheckItem[] = [];
    if (dup.length) {
      const en = dup.map(([a, b]) => `${P(a).en} = ${P(b).en}`).join(' · ');
      const kh = dup.map(([a, b]) => `${P(a).kh} = ${P(b).kh}`).join(' · ');
      items.push({
        kind: 'warn',
        title: { en: `${dup.length} pairs of provinces report identical readings`, kh: `ខេត្ត ${kn(dup.length)} គូ មានលេខវាស់ដូចគ្នាបេះបិទ` },
        detail: {
          en: `${en}. The same values in all 10 fields are very unlikely, so they are flagged and the commune forecast is used instead.`,
          kh: `${kh}។ តម្លៃដូចគ្នាទាំង ១០ ចំណុច មិនទំនងជាការពិតទេ ដូច្នេះយើងសម្គាល់ទុក ហើយពឹងលើការព្យាករណ៍តាមឃុំ សង្កាត់វិញ។`,
        },
      });
    } else {
      items.push({ kind: 'ok', title: { en: 'No duplicated provincial readings', kh: 'មិនមានលេខវាស់ស្ទួនគ្នារវាងខេត្តទេ' }, detail: { en: 'Every province reports its own values.', kh: 'ខេត្តនីមួយៗមានលេខវាស់ផ្ទាល់ខ្លួន។' } });
    }
    const reporting = codes.length, total = this.store.listProvinces().length;
    items.push({
      kind: reporting === total ? 'ok' : 'warn',
      title: { en: `${reporting} of ${total} provinces reporting`, kh: `ខេត្ត ${kn(reporting)} ក្នុងចំណោម ${kn(total)} មានទិន្នន័យ` },
      detail: { en: 'Weather, air quality and UV from the DataEF real-time APIs (saved snapshot).', kh: 'អាកាសធាតុ គុណភាពខ្យល់ និង UV ពី API របស់ DataEF (ទិន្នន័យដែលបានរក្សាទុក)។' },
    });
    const mism = this.store.listProvinces().filter((p) => this.store.provinceApiNames().get(p.code) !== p.en);
    if (mism.length) {
      const names = mism.map((p) => `${p.en} → ${this.store.provinceApiNames().get(p.code)}`).join(' · ');
      items.push({
        kind: 'info',
        title: { en: `${mism.length} province names differ between the official list and the weather API`, kh: `ឈ្មោះខេត្ត ${kn(mism.length)} សរសេរខុសគ្នា រវាងបញ្ជីផ្លូវការ និង API អាកាសធាតុ` },
        detail: { en: `${names}. Matched by province code.`, kh: `${names}។ យើងផ្គូផ្គងតាមលេខកូដខេត្ត។` },
      });
    }
    const ap = this.store.approximateCount();
    items.push({
      kind: 'info',
      title: { en: `${ap} newer communes have no boundary shape yet`, kh: `ឃុំ សង្កាត់ថ្មី ${kn(ap)} មិនទាន់មានព្រំដែនលើផែនទី` },
      detail: { en: 'They get an approximate point from their district or province.', kh: 'យើងប្រើចំណុចប្រហាក់ប្រហែល ពីស្រុក ឬខេត្តរបស់វា។' },
    });
    return items;
  }
}
