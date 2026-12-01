import { type CanActivate, type ExecutionContext, ForbiddenException, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { currentCtx } from '../database/context';
import { EntitlementsService } from './entitlements.service';

export const FEATURE_KEY = 'caraj:feature';
/** Guard a handler behind an entitlement feature key (e.g. 'tracking.live'). */
export const RequiresFeature = (feature: string) => SetMetadata(FEATURE_KEY, feature);

@Injectable()
export class EntitlementGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly entitlements: EntitlementsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const feature = this.reflector.getAllAndOverride<string>(FEATURE_KEY, [context.getHandler(), context.getClass()]);
    if (!feature) return true;
    const ctx = currentCtx();
    if (!ctx.tenantId) throw new ForbiddenException({ error: 'no_tenant' });
    const ent = (await this.entitlements.resolve(ctx.tenantId))[feature];
    if (!ent?.allowed) throw new ForbiddenException({ error: 'feature_locked', feature, reason: ent?.reason ?? 'not_in_plan' });
    return true;
  }
}
