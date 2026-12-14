# backend: Weather Forecast Cambodia API (NestJS)

Read-only API that owns `data/data.json`. No database, no auth (yet).

```
npm install
npm run start:dev      # http://localhost:4000/api/v1 (watch mode)
npm run build && npm start
```

Environment (optional): `API_PORT` (default 4000; not `PORT`, so it never clashes with the website when both run together), `WFC_CORS_ORIGINS` (default `http://localhost:3000,http://127.0.0.1:3000`), `WFC_DATA_FILE` (default `data/data.json`).

## Structure

```
src/
├─ main.ts                    bootstrap: /api/v1 prefix, CORS, port
├─ app.module.ts              wires the modules together
├─ contracts/api.types.ts     response types (copied to the frontend)
├─ common/http.ts             { data, meta } envelope, code validation
├─ data/                      DataModule + DataStore: the only code that reads data.json
└─ modules/
   ├─ locations/              provinces, districts, communes, search
   ├─ map/                    province and commune shapes
   ├─ weather/                snapshot readings, sample forecast (+ drills)
   └─ meta/                   API index, data sources, data check
```

## Endpoints

| Method & path | Returns | `meta.source` |
|---|---|---|
| `GET /provinces` | 25 provinces with population and commune count | reference |
| `GET /districts?province=17` | districts of a province | reference |
| `GET /communes?district=1710` or `?province=17` | communes | reference |
| `GET /communes/search?q=bavel&limit=7` | Khmer/English name search | reference |
| `GET /communes/171002` | one commune with district and province names | reference |
| `GET /map/provinces` | SVG paths on a 1000×835 canvas | reference |
| `GET /map/provinces/17/communes` | commune paths (or approximate points) | reference |
| `GET /readings/now` | DataEF readings per province | snapshot |
| `GET /forecast/171002?scenario=normal\|storm\|heat` | 3-day forecast; `meta.drill` for drills | sample |
| `GET /forecasts/provinces?scenario=…` | worst sample values per province and day | sample |
| `GET /forecasts/communes?province=17&scenario=…` | sample forecasts for every commune in a province | sample |
| `GET /sources` | dataset links and licences | reference |
| `GET /data-check` | checks run on the open data | snapshot |

Errors use Nest's default shape: `400` for a malformed code or scenario, `404` for an unknown code.

To add a feature: create `src/modules/<name>/` with a controller (and service if needed) and a `<name>.module.ts`, then add it to `app.module.ts`.
