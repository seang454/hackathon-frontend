import { Module } from '@nestjs/common';
import { WeatherController } from './weather.controller';
import { ForecastService } from './forecast.service';

/** Province readings (DataEF snapshot) and commune forecasts (sample, later Open-Meteo). */
@Module({ controllers: [WeatherController], providers: [ForecastService] })
export class WeatherModule {}
