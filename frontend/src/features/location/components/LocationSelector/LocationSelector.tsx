'use client';
import { useState } from 'react';
import { useLanguage } from '@/providers/LanguageProvider';
import { useCommunesOf, useDistricts, useProvinces } from '@/hooks/useWeatherData';
import { repository } from '@/lib/api/repository';
import type { CommuneDetail } from '@/types/api';

const selectCls =
  'h-11 w-full appearance-none rounded-xl border border-line bg-white bg-[url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%235b6b79%27 stroke-width=%272%27%3E%3Cpath d=%27M6 9l6 6 6-6%27/%3E%3C/svg%3E")] bg-[right_12px_center] bg-no-repeat px-3 pr-9 text-[15px] text-ink disabled:opacity-60';

/** Province → district → commune pickers. Changing a level jumps to the first commune below it. */
export function LocationSelector({ commune, onPick }: { commune: CommuneDetail | undefined; onPick: (code: string) => void }) {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const provinceCode = commune?.provinceCode ?? null;
  const districtCode = commune?.districtCode ?? null;
  const provinces = useProvinces();
  const districts = useDistricts(provinceCode);
  const communes = useCommunesOf(districtCode);

  const jump = async (filter: { province?: string; district?: string }) => {
    setBusy(true);
    try {
      const res = await repository.communes(filter);
      if (res.data[0]) onPick(res.data[0].code);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-3 sm:grid-cols-3" aria-busy={busy}>
      <Field label={t.L('Province', 'ខេត្ត/រាជធានី')}>
        <select className={selectCls} value={provinceCode ?? ''} disabled={!provinces.data || busy} onChange={(e) => jump({ province: e.target.value })}>
          {provinces.data?.data.map((p) => (
            <option key={p.code} value={p.code}>{t.pick(p)}</option>
          ))}
        </select>
      </Field>
      <Field label={t.L('District', 'ស្រុក/ខណ្ឌ')}>
        <select className={selectCls} value={districtCode ?? ''} disabled={!districts.data || busy} onChange={(e) => jump({ district: e.target.value })}>
          {districts.data?.data.map((d) => (
            <option key={d.code} value={d.code}>{t.pick(d)}</option>
          ))}
        </select>
      </Field>
      <Field label={t.L('Commune', 'ឃុំ/សង្កាត់')}>
        <select className={selectCls} value={commune?.code ?? ''} disabled={!communes.data || busy} onChange={(e) => onPick(e.target.value)}>
          {communes.data?.data.map((c) => (
            <option key={c.code} value={c.code}>
              {t.pick(c)}
              {c.approximate ? ' *' : ''}
            </option>
          ))}
        </select>
      </Field>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">{label}</span>
      {children}
    </label>
  );
}
