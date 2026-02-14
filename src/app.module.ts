import { Module } from '@nestjs/common';
import { AgentsModule } from './agents/agents.module';
import { WalletsModule } from './wallets/wallets.module';
import { PaymentsModule } from './payments/payments.module';

@Module({
  imports: [AgentsModule, WalletsModule, PaymentsModule],
})
export class AppModule {}
