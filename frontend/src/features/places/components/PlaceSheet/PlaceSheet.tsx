'use client';
import { useId, useState, type KeyboardEvent } from 'react';
import { useLanguage } from '@/providers/LanguageProvider';
import { useAppState } from '@/providers/AppStateProvider';
import { useCommune, useCommuneSearch, useCommunesOf, useDistricts, useProvinces, useVillagesOf } from '@/hooks/useWeatherData';
import { getJson } from '@/lib/api/client';
import { repository } from '@/lib/api/repository';
import { Sheet } from '@/components/ui/Sheet';
import { SearchSelect, type SearchOption } from '@/components/ui/SearchSelect';
import { IconPin, IconSearch } from '@/components/ui/Icons';
import type { Bilingual } from '@/types/domain';

/** Find a commune by name in Khmer or English, or step down province, district, commune. */
export function PlaceSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useLanguage();
  return (
    <Sheet open={open} onClose={onClose} title={t.L('Choose your commune', 'ជ្រើសរើសឃុំ សង្កាត់របស់អ្នក')}>
      <PlacePicker onDone={onClose} />
    </Sheet>
  );
}

function PlacePicker({ onDone }: { onDone: () => void }) {
  const { t } = useLanguage();
  const { communeCode, setCommuneCode } = useAppState();
  const listId = useId();
  const [text, setText] = useState('');
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const search = useCommuneSearch(text);
  const typed = text.trim();
  const results = typed && search.fresh && search.query === typed ? (search.data?.data ?? []) : [];
  const waiting = typed !== '' && (search.query !== typed || (search.loading && !search.error));

  const current = useCommune(communeCode);
  const provinces = useProvinces();
  const provinceCode = communeCode.slice(0, 2);
  const districtCode = communeCode.slice(0, 4);
  const districts = useDistricts(provinceCode);
  const communes = useCommunesOf(districtCode);
  const villages = useVillagesOf(communeCode);
  const [villageCode, setVillageCode] = useState('');
  const listError = provinces.error ?? districts.error ?? communes.error;

  const waitText = (error: Error | null) => (error ? t.L('Not loaded', 'មិនអាចបើកបាន') : t.L('Loading…', 'កំពុងបើក…'));

  const choose = (code: string) => {
    setCommuneCode(code);
    onDone();
  };
  const locate = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const { coords } = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 60_000,
        }),
      );
      const { communeCode: code } = await getJson<{ communeCode: string }>(
        `/locations/nearest?lat=${encodeURIComponent(coords.latitude)}&lng=${encodeURIComponent(coords.longitude)}`,
      );
      choose(code);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  const jump = async (filter: { province?: string; district?: string }) => {
    setBusy(true);
    setFailed(false);
    try {
      const res = await repository.communes(filter);
      if (res.data[0]) setCommuneCode(res.data[0].code);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(0, Math.min(results.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1))));
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault();
      choose(results[active].code);
    }
  };

  return (
    <div>
      <button
        type="button"
        disabled={busy}
        onClick={locate}
        className="v2-press mb-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-accent/25 bg-accent/10 px-4 text-[15px] font-semibold text-accent transition hover:bg-accent/15 disabled:opacity-60"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={busy ? 'animate-spin' : ''}>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          <circle cx="12" cy="12" r="7" />
        </svg>
        <span>{busy ? t.L('Detecting your location…', 'កំពុងរកទីតាំងរបស់អ្នក…') : t.L('Detect my current location', 'រកទីតាំងបច្ចុប្បន្នរបស់ខ្ញុំ')}</span>
      </button>
      <div className="relative">
        <IconSearch size={20} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fg2" />
        <input
          data-autofocus
          role="combobox"
          aria-label={t.L('Commune name', 'ឈ្មោះឃុំ សង្កាត់')}
          aria-expanded={typed !== ''}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={results[active] ? `${listId}-${results[active].code}` : undefined}
          autoComplete="off"
          enterKeyHint="search"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKey}
          placeholder={t.L('Commune name, such as Bavel', 'ឈ្មោះឃុំ ឧទាហរណ៍ បវេល')}
          className="h-12 w-full rounded-2xl border border-hair bg-surface pl-11 pr-4 text-[16px] text-fg placeholder:text-fg2"
        />
      </div>

      {typed !== '' && (
        <div className="mt-3 rounded-2xl bg-surface p-1.5">
          {waiting ? (
            <p role="status" className="px-3 py-3 text-[15px] text-fg2">{t.L('Searching…', 'កំពុងស្វែងរក…')}</p>
          ) : search.error ? (
            <p role="alert" className="px-3 py-3 text-[15px]">{t.L('Search is not working. The data service did not answer.', 'ស្វែងរកមិនបានទេ។ សេវាទិន្នន័យមិនឆ្លើយតប។')}</p>
          ) : results.length === 0 ? (
            <p role="status" className="px-3 py-3 text-[15px]">{t.L('No commune found. Try another spelling, or use the lists below.', 'រកមិនឃើញទេ។ សូមសាកអក្ខរាវិរុទ្ធផ្សេង ឬប្រើបញ្ជីខាងក្រោម។')}</p>
          ) : null}
          <ul id={listId} role="listbox" aria-label={t.L('Communes', 'ឃុំ សង្កាត់')}>
            {!waiting &&
              results.map((c, i) => (
                <li
                  key={c.code}
                  id={`${listId}-${c.code}`}
                  role="option"
                  aria-selected={i === active}
                  onClick={() => choose(c.code)}
                  onPointerEnter={() => setActive(i)}
                  className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 ${i === active ? 'bg-well' : ''}`}
                >
                  <IconPin size={18} className="shrink-0 text-accent" />
                  <span className="min-w-0">
                    <span className="block text-[16px] font-medium leading-normal">{t.pick(c)}</span>
                    <span className="block text-[14px] leading-normal text-fg2">{t.pick(c.district)}, {t.pick(c.province)}</span>
                  </span>
                </li>
              ))}
          </ul>
        </div>
      )}

      <div className="mt-4 rounded-2xl bg-surface p-4" aria-busy={busy}>
        <p className="mb-3 text-[15px] font-medium">{t.L('Or pick from the lists', 'ឬជ្រើសពីបញ្ជី')}</p>
        <div className="grid gap-3">
          <SearchSelect
            label={t.L('Province', 'ខេត្ត រាជធានី')}
            searchLabel={t.L('Search provinces', 'ស្វែងរកខេត្ត')}
            value={provinceCode}
            placeholder={waitText(provinces.error)}
            disabled={busy || !provinces.fresh}
            options={options(provinces.fresh ? provinces.data?.data : undefined)}
            onChange={(v) => jump({ province: v })}
          />
          <SearchSelect
            label={t.L('District', 'ស្រុក ខណ្ឌ ក្រុង')}
            searchLabel={t.L('Search districts', 'ស្វែងរកស្រុក ខណ្ឌ ក្រុង')}
            value={districtCode}
            placeholder={waitText(districts.error)}
            disabled={busy || !districts.fresh}
            options={options(districts.fresh ? districts.data?.data : undefined)}
            onChange={(v) => jump({ district: v })}
          />
          <SearchSelect
            label={t.L('Commune', 'ឃុំ សង្កាត់')}
            searchLabel={t.L('Search communes', 'ស្វែងរកឃុំ សង្កាត់')}
            value={communeCode}
            placeholder={waitText(communes.error)}
            disabled={busy || !communes.fresh}
            options={options(communes.fresh ? communes.data?.data : undefined)}
            onChange={(code) => {
              setVillageCode('');
              setCommuneCode(code);
            }}
          />
          <SearchSelect
            label={t.L('Village (optional)', 'ភូមិ (ជម្រើសបន្ថែម)')}
            searchLabel={t.L('Search villages', 'ស្វែងរកភូមិ')}
            value={villageCode}
            placeholder={
              villages.loading
                ? t.L('Loading villages…', 'កំពុងផ្ទុកភូមិ…')
                : villages.data?.length
                  ? t.L(`All ${villages.data.length} villages in commune`, `ភូមិទាំង ${t.digits(villages.data.length)} ក្នុងឃុំ`)
                  : t.L('No villages listed', 'គ្មានបញ្ជីភូមិ')
            }
            disabled={busy || !villages.data?.length}
            options={(villages.data ?? []).map((v) => ({ value: v.code, kh: v.nameKh, en: v.nameEn }))}
            onChange={setVillageCode}
          />
        </div>
        {current.fresh && current.data?.data.approximate && <p className="mt-2 text-[13px] text-fg2">{t.L('* Map position is approximate.', '* ទីតាំងលើផែនទីគ្រាន់តែប្រហាក់ប្រហែល។')}</p>}
        {(failed || listError) && <p role="alert" className="mt-2 text-[14px]">{t.L('The lists could not load. Try again soon.', 'មិនអាចបើកបញ្ជីបានទេ។ សូមសាកម្ដងទៀតបន្តិចទៀត។')}</p>}
        <button type="button" onClick={onDone} className="v2-press mt-4 min-h-12 w-full rounded-2xl bg-accent text-[16px] font-semibold text-on-accent">
          {t.L('Show this commune', 'បង្ហាញឃុំ សង្កាត់នេះ')}
        </button>
      </div>
    </div>
  );
}

const options = (places: (Bilingual & { code: string; approximate?: boolean })[] | undefined): SearchOption[] =>
  (places ?? []).map((p) => ({ value: p.code, kh: p.kh, en: p.en, mark: p.approximate ? '*' : undefined }));
