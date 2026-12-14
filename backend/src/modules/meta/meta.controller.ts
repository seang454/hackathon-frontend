import { Controller, Get } from '@nestjs/common';
import { DataStore } from '../../data/data-store.service';
import { referenceMeta, wrap } from '../../common/http';
import { DataCheckService } from './data-check.service';
import { SOURCES } from './sources';

@Controller()
export class MetaController {
  constructor(private readonly check: DataCheckService, private readonly store: DataStore) {}

  @Get()
  index() {
    return {
      name: 'Weather Forecast Cambodia API',
      note: 'Prototype. Locations and maps are reference data; readings are a saved DataEF snapshot; forecasts are sample data. Nothing is live.',
      endpoints: [
        'GET /provinces', 'GET /districts?province=17', 'GET /communes?district=1710', 'GET /communes/search?q=svay', 'GET /communes/171002',
        'GET /map/provinces', 'GET /map/provinces/17/communes', 'GET /readings/now', 'GET /forecast/171002?scenario=normal|storm|heat',
        'GET /forecasts/provinces?scenario=normal', 'GET /forecasts/communes?province=17', 'GET /sources', 'GET /data-check',
      ],
    };
  }

  @Get('sources')
  sources() {
    return wrap(SOURCES, referenceMeta());
  }

  @Get('data-check')
  dataCheck() {
    return wrap(this.check.run(), { source: 'snapshot', asOf: this.store.readingsAsOf() });
  }
}
