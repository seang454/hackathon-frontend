# Weather Forecast Cambodia

Commune-level weather warnings and practical advice for Cambodia, in Khmer and English.
Built for the Open Data × AI Venture Hackathon 1.0 (RUPP team).

> 🚧 **Work in progress, not ready yet.** Shared early so the team can view it and give feedback.
>
> **Prototype.** Forecasts and warnings use **sample data**. Province readings are a **saved DataEF snapshot** (10 Dec 2026, 16:00). No alert is ever sent.

## Folders

```
hackathon-frontend/
├─ frontend/     Next.js 15 (App Router, TypeScript, Tailwind 4, Motion)   → http://localhost:3000
├─ backend/      NestJS 11 API, owns data/data.json (read-only)             → http://localhost:4000/api/v1
└─ package.json  Scripts that run both apps together
```

## Run it

Needs Node.js 20 or newer.

```
npm run setup     # installs root, backend and frontend packages (first time only)
npm run dev       # starts the API on :4000 and the website on :3000
```

Then open http://localhost:3000. To run them separately: `npm run dev:api` and `npm run dev:web`.

Other scripts: `npm run build` (production build of both) and `npm run lint`.

## How the pieces fit

```
Browser ──► frontend (Next.js)
              hooks/useWeatherData  ──►  lib/api/repository  ──►  lib/api/client (fetch)
                                                                        │ HTTP JSON
                                                                        ▼
                                              backend (NestJS)  modules/* controllers
                                                                        │
                                                                        ▼
                                              data/DataStore  ──►  backend/data/data.json
```

- The **backend** is the only place that reads `data.json`. Every response is `{ data, meta: { source, asOf } }`, where `source` is `reference`, `snapshot` or `sample`, so the UI can always label where numbers come from.
- The **frontend** never calls `fetch` in components. Components use hooks, hooks use the `WeatherRepository` interface. Swapping the data source (a real forecast API, a database, server components) only touches `lib/api/` and the backend.
- Shared API types live in `backend/src/contracts/api.types.ts` and are copied to `frontend/src/types/api.ts`. Keep the two in step.

## What's real and what's sample

| Feature | Data |
|---|---|
| Provinces, districts, 1,661 communes, search | Real lists (MLMUPC 2025 via DataEF) |
| Map shapes | Real boundaries (OCHA via DataEF) |
| "Right now" readings, province table, data check | Real DataEF readings, **saved snapshot** (not live) |
| 3-day forecast, warnings banner, hero badge | **Sample** numbers (vary by commune) |
| Storm and heat drills | **Drill** numbers, marked *DRILL, NOT REAL* |
| Advice | Rule-based advice library (AI not connected) |
| Telegram message and CAP record | **Preview only**, nothing is sent |
| Sign in button | Placeholder; authentication comes later |

## Next steps (not built yet)

- Authentication (the Sign in button is a placeholder).
- Live forecast: replace `backend/src/modules/weather/forecast.service.ts` with an Open-Meteo or Department of Meteorology call.
- Live readings: call the DataEF real-time APIs from the backend on a schedule.
- Sending alerts (Telegram bot, CAP feed) once thresholds are agreed with the Department of Meteorology.
