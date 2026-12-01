import { Module } from '@nestjs/common';
import { StorageService } from './storage.service';
import { IntakeService } from './intake.service';
import { StorageController } from './storage.controller';

@Module({
  providers: [StorageService, IntakeService],
  controllers: [StorageController],
  exports: [StorageService, IntakeService],
})
export class StorageModule {}
