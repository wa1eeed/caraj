import { type CanActivate, type ExecutionContext, ForbiddenException, Injectable, SetMetadata, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { currentCtx } from '../database/context';
import { PermissionsService } from './permissions.service';

export const PERMISSION_KEY = 'caraj:permission';
/** Guard a handler with an RBAC permission key (resource.action). */
export const RequirePermission = (permission: string) => SetMetadata(PERMISSION_KEY, permission);

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly perms: PermissionsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const permission = this.reflector.getAllAndOverride<string>(PERMISSION_KEY, [context.getHandler(), context.getClass()]);
    if (!permission) return true;
    const ctx = currentCtx();
    if (!ctx.userId) throw new UnauthorizedException({ error: 'no_session' });
    if (!(await this.perms.can(ctx.userId, ctx.tenantId ?? null, permission))) {
      throw new ForbiddenException({ error: 'no_permission', permission });
    }
    return true;
  }
}

@Injectable()
export class PlatformGuard implements CanActivate {
  constructor(private readonly perms: PermissionsService) {}

  async canActivate(): Promise<boolean> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new UnauthorizedException({ error: 'no_session' });
    if (!(await this.perms.isPlatformStaff(ctx.userId))) throw new ForbiddenException({ error: 'not_platform_staff' });
    return true;
  }
}
