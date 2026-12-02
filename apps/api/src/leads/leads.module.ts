import { Module } from '@nestjs/common';
import { LeadsService } from './leads.service';
import { QuoteRequestsController, AdminLeadsController } from './leads.controller';

@Module({
  providers: [LeadsService],
  controllers: [QuoteRequestsController, AdminLeadsController],
  exports: [LeadsService],
})
export class LeadsModule {}
