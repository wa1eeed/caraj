import { Module } from '@nestjs/common';
import { LedgerService } from './ledger.service';
import { PaymentService } from './payment.service';
import { InvoiceService } from './invoice.service';
import { SettlementService } from './settlement.service';
import { ClaimService } from './claim.service';
import { MoneyController, AdminMoneyController } from './money.controller';

@Module({
  providers: [LedgerService, PaymentService, InvoiceService, SettlementService, ClaimService],
  controllers: [MoneyController, AdminMoneyController],
  exports: [LedgerService, PaymentService, InvoiceService, SettlementService, ClaimService],
})
export class MoneyModule {}
