import { Controller, Post, Get, Headers, Body, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { WalletsService } from './wallets.service';
import { AgentsService, Agent } from '../agents/agents.service';

interface SetupWalletDto {
  // Human operator's email for Stripe notifications
  operatorEmail?: string;
}

interface PayoutDto {
  amountCents: number;
}

@Controller('api/v1/wallets')
export class WalletsController {
  constructor(
    private readonly walletsService: WalletsService,
    private readonly agentsService: AgentsService,
  ) {}

  /**
   * Setup Stripe Connect wallet for agent
   * Returns onboarding URL for human operator to complete
   */
  @Post('setup')
  async setupWallet(
    @Headers('authorization') auth: string,
    @Body() dto: SetupWalletDto,
  ): Promise<{ onboardingUrl: string; message: string }> {
    const agent = await this.validateAuth(auth);

    if (agent.stripeConnectId) {
      throw new BadRequestException('Wallet already connected');
    }

    const result = await this.walletsService.createConnectAccount(agent.id, agent.name);
    
    // Save the Stripe account ID
    await this.agentsService.updateStripeConnectId(agent.id, result.accountId);

    return {
      onboardingUrl: result.onboardingUrl,
      message: 'Send this URL to your human operator to complete wallet setup',
    };
  }

  /**
   * Get wallet status and balance
   */
  @Get('status')
  async getStatus(@Headers('authorization') auth: string): Promise<{
    connected: boolean;
    chargesEnabled?: boolean;
    payoutsEnabled?: boolean;
    balance?: { available: number; pending: number };
  }> {
    const agent = await this.validateAuth(auth);

    if (!agent.stripeConnectId) {
      return { connected: false };
    }

    const status = await this.walletsService.getAccountStatus(agent.stripeConnectId);
    
    return {
      connected: true,
      ...status,
    };
  }

  /**
   * Request payout to bank account
   */
  @Post('payout')
  async requestPayout(
    @Headers('authorization') auth: string,
    @Body() dto: PayoutDto,
  ): Promise<{ payoutId: string; status: string }> {
    const agent = await this.validateAuth(auth);

    if (!agent.stripeConnectId) {
      throw new BadRequestException('Wallet not connected');
    }

    const payout = await this.walletsService.createPayout(
      agent.stripeConnectId,
      dto.amountCents,
    );

    return {
      payoutId: payout.id,
      status: payout.status,
    };
  }

  @Get('onboard/complete')
  async onboardComplete(): Promise<{ message: string }> {
    return { message: 'Wallet setup complete! Your agent can now receive payments.' };
  }

  @Get('onboard/refresh')
  async onboardRefresh(): Promise<{ message: string }> {
    return { message: 'Please restart the onboarding process from your agent.' };
  }

  private async validateAuth(auth: string): Promise<Agent> {
    if (!auth || !auth.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid authorization header');
    }
    
    const apiKey = auth.replace('Bearer ', '');
    const agent = await this.agentsService.findByApiKey(apiKey);
    
    if (!agent) {
      throw new UnauthorizedException('Invalid API key');
    }
    
    return agent;
  }
}
