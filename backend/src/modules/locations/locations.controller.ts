import { BadRequestException, Controller, Get, Param, Query } from '@nestjs/common';
import { DataStore } from '../../data/data-store.service';
import { adminCode, referenceMeta, wrap } from '../../common/http';

@Controller()
export class LocationsController {
  constructor(private readonly store: DataStore) {}

  @Get('provinces')
  provinces() {
    return wrap(this.store.listProvinces(), referenceMeta());
  }

  @Get('districts')
  districts(@Query('province') province?: string) {
    return wrap(this.store.districtsOf(province ? adminCode(province, 2, 'province') : undefined), referenceMeta());
  }

  @Get('communes')
  communes(@Query('district') district?: string, @Query('province') province?: string) {
    if (!district && !province) throw new BadRequestException('Give ?district= or ?province=');
    return wrap(
      this.store.communesOf({
        district: district ? adminCode(district, 4, 'district') : undefined,
        province: province ? adminCode(province, 2, 'province') : undefined,
      }),
      referenceMeta(),
    );
  }

  @Get('communes/search')
  search(@Query('q') q = '', @Query('limit') limit = '8') {
    const n = Math.min(Math.max(Number(limit) || 8, 1), 25);
    return wrap(this.store.search(q.slice(0, 60), n), referenceMeta());
  }

  @Get('communes/:code')
  commune(@Param('code') code: string) {
    return wrap(this.store.commune(adminCode(code, 6, 'commune')), referenceMeta());
  }
}
