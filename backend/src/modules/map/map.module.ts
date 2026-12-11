import { Module } from '@nestjs/common';
import { MapController } from './map.controller';

/** Province and commune boundaries (OCHA). */
@Module({ controllers: [MapController] })
export class MapModule {}
