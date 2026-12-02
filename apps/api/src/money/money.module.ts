import { Module } from '@nestjs/common';
import { LedgerService } from './ledger.service';
import { PaymentService } from './payment.service';
import { MoneyController } from './money.controller';

@Module({
  providers: [LedgerService, PaymentService],
  controllers: [MoneyController],
  exports: [LedgerService, PaymentService],
})
export class MoneyModule {}
