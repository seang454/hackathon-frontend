import { Global, Module } from '@nestjs/common';
import { DataStore } from './data-store.service';

/** Owns data/data.json. Global so every feature module can inject DataStore.
 *  To move to a database later, replace DataStore's internals and keep its methods. */
@Global()
@Module({ providers: [DataStore], exports: [DataStore] })
export class DataModule {}
