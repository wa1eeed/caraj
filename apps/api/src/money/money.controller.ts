import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PaymentService } from './payment.service';

/** Checkout, wallet and payments (wf-14, wf-22). */
@ApiTags('money')
@Controller('money')
export class MoneyController {
  constructor(private readonly payments: PaymentService) {}

  @Post('checkout/:code')
  checkout(@Param('code') code: string, @Body() body: { method?: 'card' | 'wallet' | 'applepay'; walletPartMinor?: number }) {
    return this.payments.checkout(code, body?.method, body?.walletPartMinor ?? 0);
  }

  @Get('wallet')
  wallet() {
    return this.payments.wallet();
  }

  @Post('wallet/topup')
  topUp(@Body() body: { amountMinor: number; method?: 'card' | 'applepay' }) {
    return this.payments.topUp(body.amountMinor, body.method);
  }
}
