import { Global, Module } from '@nestjs/common';
import { AuditService } from './audit.service';
import { PermissionsService } from './permissions.service';
import { PermissionsGuard, PlatformGuard } from './guards';
import { AdminTenantsController, AdminAuditController, MeController, AuditDiagController } from './tenancy.controllers';

@Global()
@Module({
  providers: [AuditService, PermissionsService, PermissionsGuard, PlatformGuard],
  controllers: [AdminTenantsController, AdminAuditController, MeController, AuditDiagController],
  exports: [AuditService, PermissionsService, PermissionsGuard, PlatformGuard],
})
export class TenancyModule {}
