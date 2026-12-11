import { Module } from '@nestjs/common';
import { LocationsController } from './locations.controller';

/** Provinces, districts, communes and commune search (MLMUPC 2025 lists). */
@Module({ controllers: [LocationsController] })
export class LocationsModule {}
