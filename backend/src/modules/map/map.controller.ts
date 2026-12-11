import { Controller, Get, Param } from '@nestjs/common';
import { DataStore } from '../../data/data-store.service';
import { adminCode, referenceMeta, wrap } from '../../common/http';

@Controller('map')
export class MapController {
  constructor(private readonly store: DataStore) {}

  /** All 25 province outlines on a 1000 x 835 canvas. */
  @Get('provinces')
  provinces() {
    return wrap({ ...this.store.mapSize, provinces: this.store.mapProvinces() }, referenceMeta());
  }

  /** Commune outlines (or approximate points) inside one province. */
  @Get('provinces/:code/communes')
  communes(@Param('code') code: string) {
    return wrap(this.store.mapCommunes(adminCode(code, 2, 'province')), referenceMeta());
  }
}
