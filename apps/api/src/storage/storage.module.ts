import { Module } from '@nestjs/common';
import { StorageService } from './storage.service';
import { IntakeService } from './intake.service';
import { ExitService } from './exit.service';
import { StorageController } from './storage.controller';

@Module({
  providers: [StorageService, IntakeService, ExitService],
  controllers: [StorageController],
  exports: [StorageService, IntakeService, ExitService],
})
export class StorageModule {}
