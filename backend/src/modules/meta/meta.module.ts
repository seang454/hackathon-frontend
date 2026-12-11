import { Module } from '@nestjs/common';
import { MetaController } from './meta.controller';
import { DataCheckService } from './data-check.service';

/** API index, data-source credits and the open-data checks. */
@Module({ controllers: [MetaController], providers: [DataCheckService] })
export class MetaModule {}
