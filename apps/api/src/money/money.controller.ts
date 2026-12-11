import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PaymentService } from './payment.service';
import { InvoiceService } from './invoice.service';
import { SettlementService } from './settlement.service';
import { ClaimService, type OpenClaimInput } from './claim.service';
import { StatementService } from './statement.service';
import { PlatformGuard } from '../tenancy/guards';
import { DatabaseService } from '../database/database.service';
import { sql } from '@caraj/db';

/** Checkout, wallet, payments, invoices, settlements and claims (wf-14/16/17/22/23/28). */
@ApiTags('money')
@Controller('money')
export class MoneyController {
  constructor(
    private readonly payments: PaymentService,
    private readonly invoices: InvoiceService,
    private readonly settlements: SettlementService,
    private readonly claims: ClaimService,
    private readonly statements: StatementService,
  ) {}

  @Get('settlements')
  settlementList() {
    return this.settlements.settlements();
  }

  @Get('statements')
  statementList() {
    return this.statements.list();
  }

  @Get('statements/:ref')
  statement(@Param('ref') ref: string) {
    return this.statements.statement(ref);
  }

  @Post('statements/generate')
  generateStatement(@Body() body: { periodStart: string; periodEnd: string }) {
    return this.statements.generate(body.periodStart, body.periodEnd);
  }

  @Get('claims')
  claimList() {
    return this.claims.claims();
  }

  @Post('claims/open/:orderCode')
  openClaim(@Param('orderCode') orderCode: string, @Body() body: OpenClaimInput) {
    return this.claims.open(orderCode, body);
  }

  @Post('claims/:code/respond')
  respond(@Param('code') code: string, @Body() body: { response: 'accept_full' | 'offer_split' | 'reject' }) {
    return this.claims.respond(code, body.response);
  }

  @Get('invoices')
  invoiceList(@Query('role') role?: 'buyer' | 'issuer') {
    return this.invoices.invoices(role ?? 'buyer');
  }

  @Get('invoices/:code')
  invoice(@Param('code') code: string) {
    return this.invoices.invoice(code);
  }

  @Post('invoices/issue/:code')
  issue(@Param('code') code: string) {
    return this.invoices.issueForOrder(code);
  }

  @Post('checkout/:code')
  checkout(@Param('code') code: string, @Body() body: { method?: 'card' | 'wallet' | 'applepay' | 'bank_transfer'; walletPartMinor?: number }) {
    return this.payments.checkout(code, body?.method, body?.walletPartMinor ?? 0);
  }

  @Get('bank-details')
  bankDetails() {
    return this.payments.bankDetails();
  }

  @Get('wallet')
  wallet() {
    return this.payments.wallet();
  }

  @Post('wallet/topup')
  topUp(@Body() body: { amountMinor: number; method?: 'card' | 'applepay' }) {
    return this.payments.topUp(body.amountMinor, body.method);
  }

  @Post('wallet/refund')
  refundToCard() {
    return this.payments.requestCardRefund();
  }
}

/** Platform-staff money operations: build/pay settlements, decide claims. */
@ApiTags('admin-money')
@UseGuards(PlatformGuard)
@Controller('admin/money')
export class AdminMoneyController {
  constructor(
    private readonly settlements: SettlementService,
    private readonly claims: ClaimService,
    private readonly db: DatabaseService,
    private readonly payments: PaymentService,
  ) {}

  @Get('claims')
  claimList() {
    return this.claims.adminClaims();
  }

  /** All provider settlements across tenants (AdminFinance). */
  @Get('settlements')
  settlementList() {
    return this.settlements.adminSettlements();
  }

  /** Bank transfers awaiting manual confirmation (AdminFinance). */
  @Get('pending-transfers')
  pendingTransfers() {
    return this.payments.pendingTransfers();
  }

  /** Confirm a received bank transfer → capture into escrow so the order proceeds. */
  @Post('payments/:orderCode/confirm-transfer')
  confirmTransfer(@Param('orderCode') orderCode: string) {
    return this.payments.confirmTransfer(orderCode);
  }

  /** AdminBilling — ID-numbering state: per-prefix issued count, last issued code,
   *  and the next code the atomic generator will produce (code_sequences.next_n,
   *  falling back to the issued count for prefixes seeded without live generation). */
  @Get('code-sequences')
  codeSequences() {
    return this.db.admin(async (tx) =>
      (await tx.execute(sql`
        select ic.prefix, ic.issued, ic.last_code,
               app.format_code(ic.prefix, (extract(year from now() at time zone 'Asia/Riyadh')::int % 100), coalesce(cs.next_n, ic.issued)) as next_code
        from (select prefix, count(*)::int as issued, max(code) as last_code from app.issued_codes group by prefix) ic
        left join app.code_sequences cs on cs.prefix = ic.prefix and cs.yy = (extract(year from now() at time zone 'Asia/Riyadh')::int % 100)
        order by ic.prefix`)) as Record<string, unknown>[],
    );
  }

  @Post('settlements/build')
  build(@Body() body: { providerCode: string; periodStart: string; periodEnd: string }) {
    return this.settlements.build(body.providerCode, body.periodStart, body.periodEnd);
  }

  @Post('settlements/:code/payout')
  payout(@Param('code') code: string, @Body() body: { ibanLast4?: string }) {
    return this.settlements.payout(code, body?.ibanLast4);
  }

  @Post('claims/:code/decide')
  decide(@Param('code') code: string, @Body() body: { level?: 1 | 2; outcome: 'provider_full' | 'split' | 'reject' | 'uphold' | 'revise'; compensateMinor: number; reasoning: string }) {
    return this.claims.decide(code, body.level ?? 1, body.outcome, body.compensateMinor, body.reasoning);
  }
}
