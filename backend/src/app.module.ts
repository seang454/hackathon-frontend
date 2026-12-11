import { Module } from '@nestjs/common';
import { DataModule } from './data/data.module';
import { LocationsModule } from './modules/locations/locations.module';
import { MapModule } from './modules/map/map.module';
import { WeatherModule } from './modules/weather/weather.module';
import { MetaModule } from './modules/meta/meta.module';

@Module({
  imports: [DataModule, LocationsModule, MapModule, WeatherModule, MetaModule],
})
export class AppModule {}
