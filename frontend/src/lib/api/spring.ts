import type { WeatherRepository } from './repository';
import type { CommuneDetail, Envelope, ForecastDay, HourlyPoint, Reading, Scenario } from '@/types/api';
import { getJson } from './client';
import { withCommonSpelling } from '@/lib/domain/placeNames';
import { parseReadingTime } from '@/lib/domain/age';

type Place = Pick<CommuneDetail,'code'|'en'|'kh'|'lat'|'lon'> & {
  district_en:string; district_kh:string; province_en:string; province_kh:string;
};
const fields=['precipitation_sum','precipitation_probability_max','temperature_2m_max','wind_gusts_10m_max'] as const;
type Daily = {time:string[]; temperature_2m_min?: (number|null)[]; uv_index_max?: (number|null)[]} & Record<typeof fields[number], (number|null)[]>;
type Hourly = {
  time?: string[];
  temperature_2m?: (number | null)[];
  precipitation_probability?: (number | null)[];
  precipitation?: (number | null)[];
  weather_code?: (number | null)[];
};
type Point = {code:string; fetchedAt:string; daily:Daily};
function hourlyPoints(hourly: Hourly | undefined, date: string, scenario: Scenario): HourlyPoint[] {
  if (!Array.isArray(hourly?.time) || !hourly.time.length) return [];
  // Start from the current Cambodia hour (UTC+7) and pick 5 upcoming 3-hour slots
  const cambodiaNow = new Date(Date.now() + 25200000);
  const currentIsoHour = `${cambodiaNow.toISOString().slice(0, 13)}:00`;
  let startIdx = hourly.time.findIndex((t) => t >= currentIsoHour);
  if (startIdx < 0) {
    startIdx = hourly.time.findIndex((t) => t.startsWith(`${date}T`));
  }
  if (startIdx < 0) startIdx = 0;

  const points: HourlyPoint[] = [];
  for (let step = 0; step < 5; step++) {
    const idx = startIdx + step * 3;
    if (idx >= hourly.time.length) break;
    const rawTime = hourly.time[idx];
    const slot = rawTime?.slice(11, 16) ?? '';
    const temp = hourly.temperature_2m?.[idx];
    if (!slot || typeof temp !== 'number' || !Number.isFinite(temp)) continue;
    const rawChance = hourly.precipitation_probability?.[idx];
    const rawRain = hourly.precipitation?.[idx];
    const rawCode = hourly.weather_code?.[idx];
    const rainChance = typeof rawChance === 'number' && Number.isFinite(rawChance) ? rawChance : 0;
    const rainMm = typeof rawRain === 'number' && Number.isFinite(rawRain) ? rawRain : 0;
    const weatherCode = typeof rawCode === 'number' && Number.isFinite(rawCode) ? rawCode : null;
    if (scenario === 'storm') {
      points.push({ time: slot, tempC: Math.min(temp, 29), rainChance: 100, rainMm: Math.max(rainMm, 12), weatherCode: 95 });
    } else if (scenario === 'heat') {
      points.push({ time: slot, tempC: Math.max(temp, slot === '12:00' || slot === '15:00' ? 42 : 36), rainChance: 0, rainMm: 0, weatherCode: 0 });
    } else {
      points.push({ time: slot, tempC: temp, rainChance, rainMm, weatherCode });
    }
  }
  return points;
}
type Shape = {properties:Record<string,unknown>; geometry:{type:string;coordinates:unknown}};
type Ring = number[][];
const point = (lon:number,lat:number) => ({x:Math.round((lon-102)*180), y:Math.round((14.8-lat)*190)});
function outline(shape:Shape) {
  const g=shape.geometry;
  const polygons=g.type==='Polygon'?[g.coordinates as Ring[]]:g.type==='MultiPolygon'?g.coordinates as Ring[][]:[];
  return polygons.flat().map(ring=>ring.map(([lon,lat],i)=>{
    const {x,y}=point(lon,lat);
    return (i?'L':'M')+x+' '+y;
  }).join('')+'Z').join('');
}
function pack<T>(data:T,asOf?:string):Envelope<T>{
  return {data,meta:{source:asOf?'snapshot':'reference',asOf:asOf??new Date().toISOString()}};
}
function fresh(ms:number,limit=5400000){
  const age=Date.now()-ms;
  return age>=-300000 && age<limit;
}
export function forecastDays(row:Point, scenario:Scenario):ForecastDay[]{
  const d=row.daily;
  if(!fresh(Date.parse(row.fetchedAt),9000000) || !Array.isArray(d?.time)) return [];
  const result:ForecastDay[]=[];
  for(let n=0;n<7;n++){
    const date=new Date(Date.now()+25200000+n*86400000).toISOString().slice(0,10);
    const i=d.time.indexOf(date);
    const values=fields.map(k=>d[k]?.[i]);
    if(i<0 || !values.every(Number.isFinite)) break;
    const [rainMm,rainChance,maxTempC,maxGustKmh]=values as number[];
    if(rainMm<0 || rainChance<0 || rainChance>100 || maxGustKmh<0) break;
    const rawMin = d.temperature_2m_min?.[i];
    const minTempC = typeof rawMin === 'number' && Number.isFinite(rawMin) ? rawMin : undefined;
    const day:ForecastDay={date,rainMm,rainChance,maxTempC,maxGustKmh,...(minTempC!==undefined?{minTempC}:{})};
    if(scenario==='storm') Object.assign(day,{rainMm:60,rainChance:100,maxGustKmh:85});
    if(scenario==='heat') day.maxTempC=42;
    result.push(day);
  }
  return result;
}
type Observation={
  code:string; temp_c:number; feelslike_c:number; humidity:number; precip_mm:number;
  wind_kph:number; gust_kph:number; wind_dir:string; cloud:number; condition_text:string;
  last_updated:string; pm2_5:number|null; pm10:number|null; us_epa_index:number|null; uv:number|null;
};
function heatIndex(c:number,h:number){
  const f=c*1.8+32;
  const simple=(f+61+(f-68)*1.2+h*.094)/2;
  if((simple+f)/2<80) return (simple-32)/1.8;
  let hi=-42.379+2.04901523*f+10.14333127*h-.22475541*f*h-.00683783*f*f-.05481717*h*h+
    .00122874*f*f*h+.00085282*f*h*h-.00000199*f*f*h*h;
  if(h<13 && f>=80 && f<=112) hi-=(13-h)/4*Math.sqrt((17-Math.abs(f-95))/17);
  if(h>85 && f>=80 && f<=87) hi+=(h-85)/10*(87-f)/5;
  return (hi-32)/1.8;
}
export function springRepository(get= getJson):WeatherRepository {
  let catalog:Promise<CommuneDetail[]>|undefined;
  const places=()=>catalog??=get<Place[]>('/weather/dashboard/places').then(rows=>withCommonSpelling(rows.map(r=>({
    ...r,...point(r.lon,r.lat),approximate:true,provinceCode:r.code.slice(0,2),districtCode:r.code.slice(0,4),
    district:{en:r.district_en,kh:r.district_kh},province:{en:r.province_en,kh:r.province_kh}
  })))).catch(e=>{catalog=undefined;throw e});
  const provinces=async()=>{
    const all=await places();
    return Array.from(new Map(all.map(c=>[c.provinceCode,c.province])),([code,name])=>({
      ...name,code,population:null,communeCount:all.filter(c=>c.provinceCode===code).length
    }));
  };
  const daily=(province?:string)=>get<Point[]>('/weather/dashboard/daily'+(province?'?province='+encodeURIComponent(province):''));
  return {
    provinces:async()=>pack(await provinces()),
    districts:async provinceCode=>pack(Array.from(new Map((await places()).filter(c=>c.provinceCode===provinceCode)
      .map(c=>[c.districtCode,c.district])),([code,name])=>({...name,code,provinceCode}))),
    communes:async f=>pack((await places()).filter(c=>(!f.district||c.districtCode===f.district)&&(!f.province||c.provinceCode===f.province))),
    commune:async code=>{
      const found=(await places()).find(c=>c.code===code);
      if(!found) throw Error('Unknown commune');
      return pack(found);
    },
    searchCommunes:async(q,limit=7)=>pack((await places()).filter(c=>
      [c.en,c.kh,c.code,c.district.en,c.district.kh,c.province.en,c.province.kh].some(v=>v.toLowerCase().includes(q.trim().toLowerCase()))).slice(0,limit)),
    provinceMap:async()=>{
      const geo=await get<{features?:Shape[]; data?:{features?:Shape[]}}>('/map/boundaries/province');
      const features=geo.features??geo.data?.features??[];
      const shapes=(await provinces()).map(p=>{
        const shape=features.find(s=>Object.entries(s.properties??{}).some(([key,v])=>
          /^(adm1_pcode|hrpcode|province_code|pro_code|code|pcode|gid_1|PRO_CODE_1)$/i.test(key)
          && String(v).replace(/^KH/i,'').padStart(2,'0')===p.code));
        return {...p,path:shape?outline(shape):''};
      });
      if(!shapes.length||shapes.some(p=>!p.path)) throw Error('Incomplete province boundaries');
      return pack({width:1000,height:835,provinces:shapes});
    },
    communeMap:async code=>pack((await places()).filter(c=>c.provinceCode===code&&Number.isFinite(c.lat)&&Number.isFinite(c.lon)).map(c=>({...c,path:null}))),
    readings:async()=>{
      const [obs, dailyRows] = await Promise.all([
        get<Observation[]>('/weather/dashboard/readings'),
        daily().catch(() => [] as Point[]),
      ]);
      const todayIso = new Date(Date.now() + 25200000).toISOString().slice(0, 10);
      const uvByProvince = new Map<string, number>();
      for (const row of dailyRows) {
        if (row.code.length !== 2 || !Array.isArray(row.daily?.time)) continue;
        const idx = row.daily.time.indexOf(todayIso);
        const uvVal = idx >= 0 ? row.daily.uv_index_max?.[idx] : row.daily.uv_index_max?.[0];
        if (typeof uvVal === 'number' && Number.isFinite(uvVal)) {
          uvByProvince.set(row.code, uvVal);
        }
      }
      const result:Record<string,Reading>={};
      for(const r of obs){
        if(!fresh(parseReadingTime(r.last_updated)??0)||![r.temp_c,r.humidity,r.feelslike_c,r.precip_mm,r.wind_kph,r.gust_kph,r.cloud].every(Number.isFinite)) continue;
        const resolvedUv = typeof r.uv === 'number' && Number.isFinite(r.uv) ? r.uv : (uvByProvince.get(r.code) ?? null);
        result[r.code]={tempC:r.temp_c,feelsLikeC:r.feelslike_c,heatIndexC:heatIndex(r.temp_c,r.humidity),
          humidity:r.humidity,rainMm:r.precip_mm,windKmh:r.wind_kph,gustKmh:r.gust_kph,windDir:r.wind_dir??'',
          cloud:r.cloud,condition:r.condition_text??'',updated:r.last_updated,pm25:r.pm2_5??null,
          pm10:r.pm10??null,usEpaIndex:r.us_epa_index??null,uv:resolvedUv};
      }
      return pack(result,Object.values(result).map(r=>r.updated).sort().at(-1)??'');
    },
    forecast:async(code,scenario)=>{
      const r=await get<{forecast:{daily:Daily; hourly?:Hourly};stale:boolean;fetchedAt:string}>('/weather/forecast?code='+encodeURIComponent(code));
      const days=r.stale?[]:forecastDays({code,daily:r.forecast.daily,fetchedAt:r.fetchedAt},scenario);
      if(!days.length) throw Error('No recent forecast');
      const hourly=hourlyPoints(r.forecast.hourly,days[0].date,scenario);
      if(hourly.length) days[0]={...days[0],hourly};
      return pack(days,r.fetchedAt);
    },
    provinceForecasts:async scenario=>{
      const rows=await daily();
      return pack(Object.fromEntries(rows.filter(r=>r.code.length===2).map(r=>[r.code,{communes:0,worst:forecastDays(r,scenario)}])),rows.map(r=>r.fetchedAt).sort().at(-1));
    },
    communeForecasts:async(code,scenario)=>{
      const rows=(await daily(code)).filter(r=>r.code.length===6&&r.code.startsWith(code));
      return pack(Object.fromEntries(rows.map(r=>[r.code,forecastDays(r,scenario)])),rows.map(r=>r.fetchedAt).sort().at(-1));
    },
    sources:async()=>pack([
      {label:'DataEF (Ministry of Economy and Finance)',url:'https://data.mef.gov.kh/'},
      {label:'Open-Meteo (Weather, Soil & Flood Forecast)',url:'https://open-meteo.com/'},
      {label:'Cambodia Agricultural Knowledge Base (pgvector RAG)',url:'https://backend-weather.seang.shop/swagger-ui/index.html'},
    ]),
    dataCheck:async()=>{
      const [rows, obs] = await Promise.all([daily(), get<Observation[]>('/weather/dashboard/readings')]);
      const forecastCount=rows.filter(r=>r.code.length===2&&forecastDays(r,'normal').length>=3).length;
      const readingCount=obs.filter(r=>fresh(parseReadingTime(r.last_updated)??0)).length;
      return pack([
        {kind:forecastCount===25?'ok':'warn',title:{en:'Live provincial forecasts (Open-Meteo)',kh:'ការព្យាករណ៍ខេត្តផ្ទាល់ (Open-Meteo)'},
          detail:{en:forecastCount+' / 25',kh:forecastCount+' / 25'}},
        {kind:readingCount===25?'ok':'warn',title:{en:'Live provincial readings (DataEF)',kh:'លេខវាស់ខេត្តផ្ទាល់ (DataEF)'},
          detail:{en:readingCount+' / 25',kh:readingCount+' / 25'}},
      ]);
    }
  };
}
