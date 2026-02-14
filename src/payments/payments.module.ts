import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { AgentsModule } from '../agents/agents.module';
import { WalletsModule } from '../wallets/wallets.module';

@Module({
  imports: [AgentsModule, WalletsModule],
  controllers: [PaymentsController],
  providers: [PaymentsService],
})
export class PaymentsModule {}
