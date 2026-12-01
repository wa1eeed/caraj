import { Global, Module } from '@nestjs/common';
import { GatewayService } from './gateway.service';
import { WebhooksController } from './webhooks.controller';
import { AdminIntegrationsController } from './admin-integrations.controller';
import { GatewayDiagController } from './gateway-diag.controller';

@Global()
@Module({
  providers: [GatewayService],
  controllers: [WebhooksController, AdminIntegrationsController, GatewayDiagController],
  exports: [GatewayService],
})
export class GatewayModule {}
