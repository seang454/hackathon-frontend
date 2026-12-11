import { BadRequestException, Controller, Get, Param, Query } from '@nestjs/common';
import { DataStore } from '../../data/data-store.service';
import { adminCode, wrap } from '../../common/http';
import { ForecastService } from './forecast.service';
import type { Scenario } from '../../contracts/api.types';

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
}
