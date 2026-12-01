import { Controller, Get } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { GatewayService } from './gateway.service';
import { GatewayRoute } from './routes';

/** Dev-only: exercises the gateway end-to-end (gw_ ids + call log). */
@Controller('_diag')
export class GatewayDiagController {
  constructor(
    private readonly gateway: GatewayService,
    private readonly db: DatabaseService,
  ) {}

  @Get('gateway')
  async diag() {
    const phone = `+96650${randomBytes(3).readUIntBE(0, 3) % 1000000}`;
    const otp = await this.gateway.call(GatewayRoute.otpSend, { phone, purpose: 'login' });
    const verify = await this.gateway.otpVerify(String(otp.data.otpId), String(otp.data.devCode));
    const email = await this.gateway.emailSend('user@example.com', 'order.placed');
    const route = await this.gateway.geoRoute([
      [46.6753, 24.7136],
      [50.1033, 26.4207],
    ]);
    const callLogCount = await this.db.admin(async (tx) => {
      const r = (await tx.execute(sql`select count(*)::int as c from gateway_call_logs`)) as Array<Record<string, unknown>>;
      return Number(r[0]?.c);
    });
    return {
      otp: { gwId: otp.gwId, otpId: otp.data.otpId },
      verify: verify.data,
      email: { gwId: email.gwId },
      route: route.data,
      callLogCount,
    };
  }
}
