import { Injectable } from '@nestjs/common';
import Stripe from 'stripe';

@Injectable()
export class WalletsService {
  private stripe: Stripe;

  constructor() {
    // Initialize Stripe with test key (env override in production)
    this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder', {
      apiVersion: '2026-01-28.clover',
    });
  }

  /**
   * Create a Stripe Connect Express account for an AI agent
   */
  async createConnectAccount(agentId: string, agentName: string): Promise<{
    accountId: string;
    onboardingUrl: string;
  }> {
    // Create Express account for the agent
    const account = await this.stripe.accounts.create({
      type: 'express',
      metadata: {
        agent_id: agentId,
        agent_name: agentName,
        platform: 'agent-payments-mvp',
      },
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
    });

    // Generate onboarding link
    const accountLink = await this.stripe.accountLinks.create({
      account: account.id,
      refresh_url: `${process.env.APP_URL || 'http://localhost:3000'}/api/v1/wallets/onboard/refresh`,
      return_url: `${process.env.APP_URL || 'http://localhost:3000'}/api/v1/wallets/onboard/complete`,
      type: 'account_onboarding',
    });

    return {
      accountId: account.id,
      onboardingUrl: accountLink.url,
    };
  }

  /**
   * Get account status and balance
   */
  async getAccountStatus(stripeConnectId: string): Promise<{
    chargesEnabled: boolean;
    payoutsEnabled: boolean;
    balance: { available: number; pending: number };
  }> {
    const account = await this.stripe.accounts.retrieve(stripeConnectId);
    const balance = await this.stripe.balance.retrieve({
      stripeAccount: stripeConnectId,
    });

    return {
      chargesEnabled: account.charges_enabled,
      payoutsEnabled: account.payouts_enabled,
      balance: {
        available: balance.available.reduce((sum, b) => sum + b.amount, 0),
        pending: balance.pending.reduce((sum, b) => sum + b.amount, 0),
      },
    };
  }

  /**
   * Transfer funds to agent's connected account
   */
  async transferToAgent(
    stripeConnectId: string,
    amountCents: number,
    description: string,
  ): Promise<Stripe.Transfer> {
    return this.stripe.transfers.create({
      amount: amountCents,
      currency: 'usd',
      destination: stripeConnectId,
      description,
    });
  }

  /**
   * Create payout from agent's connected account to their bank
   */
  async createPayout(
    stripeConnectId: string,
    amountCents: number,
  ): Promise<Stripe.Payout> {
    return this.stripe.payouts.create(
      {
        amount: amountCents,
        currency: 'usd',
      },
      {
        stripeAccount: stripeConnectId,
      },
    );
  }
}
