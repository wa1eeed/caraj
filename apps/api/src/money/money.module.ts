import { Module } from '@nestjs/common';
import { LedgerService } from './ledger.service';
import { PaymentService } from './payment.service';
import { InvoiceService } from './invoice.service';
import { SettlementService } from './settlement.service';
import { ClaimService } from './claim.service';
import { StatementService } from './statement.service';
import { MoneyController, AdminMoneyController } from './money.controller';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  providers: [LedgerService, PaymentService, InvoiceService, SettlementService, ClaimService, StatementService],
  controllers: [MoneyController, AdminMoneyController],
  exports: [LedgerService, PaymentService, InvoiceService, SettlementService, ClaimService, StatementService],
})
export class MoneyModule {}
