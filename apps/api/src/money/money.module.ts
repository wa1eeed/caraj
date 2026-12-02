import { Module } from '@nestjs/common';
import { LedgerService } from './ledger.service';
import { PaymentService } from './payment.service';
import { InvoiceService } from './invoice.service';
import { MoneyController } from './money.controller';

@Module({
  providers: [LedgerService, PaymentService, InvoiceService],
  controllers: [MoneyController],
  exports: [LedgerService, PaymentService, InvoiceService],
})
export class MoneyModule {}
