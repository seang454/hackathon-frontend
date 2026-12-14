# frontend: Weather Forecast Cambodia (Next.js)

Next.js 15 App Router, TypeScript, Tailwind CSS 4, Motion. Talks to the NestJS backend; holds no data files itself.

```
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
npm install
npm run dev                  # http://localhost:3000 (start the backend first)
npm run build && npm start
```

## Structure

Every component has its own folder with an `index.ts`, so imports stay short (`@/components/ui/Card`).
Every feature has a `components/` folder (and `hooks/` if needed) plus an `index.ts` that is its public entry point (`@/features/warnings`).

```
src/
├─ app/                      layout (font, providers), page, globals.css (Figma tokens)
├─ config/env.ts             API URL, timeout, default commune
├─ types/                    api.ts (copy of backend contract), domain.ts (Level, Alert, Audience…)
├─ lib/
│  ├─ api/                   client.ts (fetch + typed errors), repository.ts (WeatherRepository interface)
│  ├─ domain/                levels, warning rules, advice library, Telegram/CAP share text
│  └─ i18n/                  Khmer/English formatting (Khmer digits, dates, conditions)
├─ hooks/                    useResource (loading/error/retry), useWeatherData, useScrollSpy
├─ providers/                LanguageProvider (Khmer default, remembered on the device)
├─ components/
│  ├─ layout/
│  │  ├─ Navbar/             Navbar.tsx + index.ts (search slot, language, Sign in placeholder)
│  │  ├─ Sidebar/  MobileTabs/  Footer/  LanguageToggle/
│  │  └─ navigation.ts       section list shared by Sidebar and MobileTabs
│  └─ ui/
│     └─ Card/  Reveal/  WarningBadge/  LevelIcon/  States/  Icons/
└─ features/
   ├─ dashboard/             components/Dashboard, hooks/useDashboard (all page state), index.ts
   ├─ warnings/              components/WarningBanner (top notification), components/DrillControls
   ├─ forecast/              components/Hero
   ├─ location/              components/CommuneSearch, components/LocationSelector
   ├─ map/                   components/MapCard, components/MapView
   ├─ conditions/            components/NowCard
   ├─ advice/                components/AdviceCard
   ├─ share/                 components/SharePreview
   ├─ provinces/             components/ProvinceTable
   └─ data-check/            components/DataCheckCard
```

To add a component: create `components/ui/MyThing/MyThing.tsx` and `index.ts` with `export * from './MyThing';`.
To add a feature: create `features/my-feature/components/...` and export it from `features/my-feature/index.ts`.

Rules of thumb: components never call `fetch` (use a hook), domain logic in `lib/domain` has no React, and every number on screen carries a SAMPLE / SNAPSHOT / DRILL / PREVIEW tag.

## Accessibility and motion

- Every control works with the keyboard and shows a visible focus ring. The banner is a button with `aria-expanded`; Escape closes it and returns focus.
- Warning levels use colour, shape and words.
- Animations are short (cards fade up once, banner drops down in 240 ms, map glides in 750 ms) and switch off under "reduce motion".

## Version 2 (branch `redesign-v2`)

| Page | Feature folder |
|---|---|
| `/` Home | `features/home` |
| `/map` Map | `features/map-page` |
| `/provinces` Provinces | `features/provinces-page` |
| `/advice` Advice | `features/advice-page` |
| `/about` About the data | `features/about-page` |
| `/classic` Version 1, kept as a backup | `features/dashboard` and the other v1 folders |

- The submitted version is tagged `v1`.
- `components/layout/PageFrame` holds the bars, sheets and sky and stays in place between pages. `providers/WeatherProvider` gives every page the chosen commune's weather.
- Colours follow `<html data-theme>`, never the computer's setting directly. Use the `--c-*` variables (`bg-surface`, `text-fg`…).
- Levels come from `lib/domain/rules.ts`. `warningStatus.ts` and `areaLevel.ts` return "missing" instead of "No warning" when numbers are absent.
- `lib/domain/advice.ts`: if there is danger today, advice is about personal safety only.
- Weak phones get `<html data-perf="low">` (no blur, still sky). Others only switch after repeated slow drawing (`lib/watchSmoothness.ts`).
- To review skies in development, add `?sky=sun|cloud|rain|storm&time=day|dusk|night`.
- Kantumruy Pro is in `src/fonts` (SIL Open Font License).
