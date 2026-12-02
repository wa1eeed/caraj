import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SaleService } from './sale.service';
import { OwnershipService, type CreateTransferInput } from './ownership.service';
import { SaleChainService } from './sale-chain.service';
import { PlatformGuard } from '../tenancy/guards';

/** Auction after-sale + ownership transfer (wf-12/13). */
@ApiTags('sales-ownership')
@Controller('auctions')
export class SalesController {
  constructor(
    private readonly sales: SaleService,
    private readonly ownership: OwnershipService,
  ) {}

  @Post('lots/:code/close')
  close(@Param('code') code: string) {
    return this.sales.closeLot(code);
  }

  @Post('jobs/close-ended')
  @UseGuards(PlatformGuard)
  closeEnded() {
    return this.sales.closeEndedAuctions();
  }

  @Get('sales')
  saleList() {
    return this.sales.sales();
  }

  @Get('ownership')
  transfers() {
    return this.ownership.transfers();
  }

  @Get('ownership/:code')
  transfer(@Param('code') code: string) {
    return this.ownership.transfer(code);
  }

  @Post('ownership')
  create(@Body() body: CreateTransferInput) {
    return this.ownership.create(body);
  }

  @Post('ownership/:code/doc/:docKey')
  setDoc(@Param('code') code: string, @Param('docKey') docKey: string, @Body() body: { status: 'uploaded' | 'verified' | 'rejected'; note?: string }) {
    return this.ownership.setDoc(code, docKey, body.status, body.note);
  }

  @Post('ownership/:code/advance')
  advance(@Param('code') code: string, @Body() body: { to: 'verifying' | 'submitted' | 'transferred' | 'rejected'; authorityRef?: string }) {
    return this.ownership.advance(code, body.to, body.authorityRef);
  }
}

/** Auction after-sale chain (AuctionSales, wf-12). */
@ApiTags('after-sale')
@Controller('provider/auctions/sales')
export class AfterSaleController {
  constructor(private readonly chain: SaleChainService) {}

  @Get()
  list() {
    return this.chain.sales();
  }

  @Post(':lot/pay')
  pay(@Param('lot') lot: string) {
    return this.chain.collectPayment(lot);
  }

  @Post(':lot/advance')
  advance(@Param('lot') lot: string) {
    return this.chain.advance(lot);
  }

  @Post(':lot/payout')
  payout(@Param('lot') lot: string) {
    return this.chain.payout(lot);
  }

  @Post(':lot/reoffer')
  reoffer(@Param('lot') lot: string) {
    return this.chain.reofferSecond(lot);
  }
}
