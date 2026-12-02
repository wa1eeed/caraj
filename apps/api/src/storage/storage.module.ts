import { Module } from '@nestjs/common';
import { StorageService } from './storage.service';
import { IntakeService } from './intake.service';
import { ExitService } from './exit.service';
import { StorageController, AdminStorageController } from './storage.controller';
import { RenewalService } from './renewal.service';
import { MoneyModule } from '../money/money.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [MoneyModule, NotificationsModule],
  providers: [StorageService, IntakeService, ExitService, RenewalService],
  controllers: [StorageController, AdminStorageController],
  exports: [StorageService, IntakeService, ExitService, RenewalService],
})
export class StorageModule {}
