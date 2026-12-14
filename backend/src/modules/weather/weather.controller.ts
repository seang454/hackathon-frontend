import { BadRequestException, Controller, Get, Param, Query } from '@nestjs/common';
import { DataStore } from '../../data/data-store.service';
import { adminCode, wrap } from '../../common/http';
import { ForecastService } from './forecast.service';
import type { ForecastDay, Meta, ProvinceForecast, Scenario } from '../../contracts/api.types';

const SCENARIOS: Scenario[] = ['normal', 'storm', 'heat'];

@Controller()
export class WeatherController {
  constructor(private readonly store: DataStore, private readonly forecastService: ForecastService) {}

  /** Current conditions for every province: the saved DataEF snapshot, not live. */
  @Get('readings/now')
  now() {
    return wrap(this.store.readings(), {
      source: 'snapshot',
      asOf: this.store.readingsAsOf(),
      note: 'Saved DataEF real-time readings (weather, air quality, UV) for each province. Not live.',
    });
  }

  /** Worst sample values in each province, for colouring the country map. Read-only, same sample numbers as /forecast/:code. */
  @Get('forecasts/provinces')
  provinceForecasts(@Query('scenario') scenario = 'normal') {
    const s = this.scenario(scenario);
    const data: Record<string, ProvinceForecast> = {};
    for (const p of this.store.listProvinces()) {
      const all = this.store.communesOf({ province: p.code }).map((c) => this.forecastService.forecast(c.code, s));
      data[p.code] = { communes: all.length, worst: worstOf(all) };
    }
    return wrap(data, this.sampleMeta(s));
  }

  /** Sample forecasts for every commune in one province. */
  @Get('forecasts/communes')
  communeForecasts(@Query('province') province?: string, @Query('scenario') scenario = 'normal') {
    const s = this.scenario(scenario);
    const p = this.store.province(adminCode(province, 2, 'province')); // 404 for unknown provinces
    const data: Record<string, ForecastDay[]> = {};
    for (const c of this.store.communesOf({ province: p.code })) data[c.code] = this.forecastService.forecast(c.code, s);
    return wrap(data, this.sampleMeta(s));
  }

  /** Sample 3-day forecast for one commune. `storm` and `heat` are drills. */
  @Get('forecast/:code')
  forecast(@Param('code') code: string, @Query('scenario') scenario = 'normal') {
    if (!SCENARIOS.includes(scenario as Scenario)) throw new BadRequestException('scenario must be normal, storm or heat');
    const s = scenario as Scenario;
    this.store.commune(adminCode(code, 6, 'commune')); // 404 for unknown communes
    return wrap(this.forecastService.forecast(code, s), {
      source: 'sample',
      asOf: new Date().toISOString(),
      drill: s !== 'normal',
      note: s === 'normal' ? 'Sample 3-day forecast for the prototype. Not a real forecast.' : 'DRILL numbers. Not a real forecast.',
    });
  }

  private scenario(value: string): Scenario {
    if (!SCENARIOS.includes(value as Scenario)) throw new BadRequestException('scenario must be normal, storm or heat');
    return value as Scenario;
  }

  private sampleMeta(s: Scenario): Meta {
    return {
      source: 'sample',
      asOf: new Date().toISOString(),
      drill: s !== 'normal',
      note: s === 'normal' ? 'Sample 3-day forecasts for the prototype. Not real forecasts.' : 'DRILL numbers. Not real forecasts.',
    };
  }
}

/** Highest value of each number on each day. Levels only rise with these numbers, so this gives the most serious level. */
function worstOf(all: ForecastDay[][]): ForecastDay[] {
  return [0, 1, 2].flatMap((i) => {
    const days = all.map((f) => f[i]).filter(Boolean);
    if (!days.length) return [];
    const max = (k: 'rainMm' | 'rainChance' | 'maxTempC' | 'maxGustKmh') => Math.max(...days.map((d) => d[k]));
    return [{ date: days[0].date, rainMm: max('rainMm'), rainChance: max('rainChance'), maxTempC: max('maxTempC'), maxGustKmh: max('maxGustKmh') }];
  });
}
