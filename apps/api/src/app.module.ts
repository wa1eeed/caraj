import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { GatewayModule } from './gateway/gateway.module';
import { IdentityModule } from './identity/identity.module';
import { TenancyModule } from './tenancy/tenancy.module';
import { EntitlementsModule } from './entitlements/entitlements.module';
import { OnboardingModule } from './onboarding/onboarding.module';
import { CatalogModule } from './catalog/catalog.module';
import { VehiclesModule } from './vehicles/vehicles.module';
import { PricingModule } from './pricing/pricing.module';
import { OrdersModule } from './orders/orders.module';
import { AuctionsModule } from './auctions/auctions.module';
import { CompanyModule } from './company/company.module';
import { NotificationsModule } from './notifications/notifications.module';
import { LeadsModule } from './leads/leads.module';
import { AssessmentModule } from './assessment/assessment.module';
import { ActivationModule } from './activation/activation.module';
import { OverviewModule } from './overview/overview.module';
import { StorageModule } from './storage/storage.module';
import { MoneyModule } from './money/money.module';
import { HealthController } from './health/health.controller';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule, GatewayModule, IdentityModule, TenancyModule, EntitlementsModule, OnboardingModule, CatalogModule, VehiclesModule, PricingModule, OrdersModule, StorageModule, MoneyModule, AuctionsModule, CompanyModule, NotificationsModule, LeadsModule, AssessmentModule, ActivationModule, OverviewModule],
  controllers: [HealthController],
})
export class AppModule {}
