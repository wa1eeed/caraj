import { Global, Module } from '@nestjs/common';
import { EntitlementsService } from './entitlements.service';
import { EntitlementGuard } from './guard';
import { AdminEntitlementsController, ProviderServicesController, EntitlementsDiagController } from './entitlements.controllers';

@Global()
@Module({
  providers: [EntitlementsService, EntitlementGuard],
  controllers: [AdminEntitlementsController, ProviderServicesController, EntitlementsDiagController],
  exports: [EntitlementsService, EntitlementGuard],
})
export class EntitlementsModule {}
