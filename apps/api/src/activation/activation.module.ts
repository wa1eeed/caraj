import { Module } from '@nestjs/common';
import { ActivationService } from './activation.service';
import { ActivationController, AdminActivationController } from './activation.controller';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  providers: [ActivationService],
  controllers: [ActivationController, AdminActivationController],
  exports: [ActivationService],
})
export class ActivationModule {}
