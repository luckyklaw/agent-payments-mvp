import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { WalletsService } from '../wallets/wallets.service';
import { AgentsService } from '../agents/agents.service';

export interface Payment {
  id: string;
  fromAgentId: string;
  toAgentId: string;
  amountCents: number;
  description: string;
  status: 'pending' | 'completed' | 'failed';
  createdAt: Date;
  completedAt?: Date;
}

export interface Invoice {
  id: string;
  fromAgentId: string;
  toAgentId: string;
  amountCents: number;
  description: string;
  status: 'pending' | 'paid' | 'cancelled';
  createdAt: Date;
  paidAt?: Date;
}

@Injectable()
export class PaymentsService {
  private payments: Map<string, Payment> = new Map();
  private invoices: Map<string, Invoice> = new Map();

  constructor(
    private readonly walletsService: WalletsService,
    private readonly agentsService: AgentsService,
  ) {}

  /**
   * Agent-to-agent payment (platform balance transfer)
   */
  async createPayment(
    fromAgentId: string,
    toAgentId: string,
    amountCents: number,
    description: string,
  ): Promise<Payment> {
    const fromAgent = await this.agentsService.findById(fromAgentId);
    const toAgent = await this.agentsService.findById(toAgentId);

    if (!fromAgent || !toAgent) {
      throw new Error('Agent not found');
    }

    if (fromAgent.balance < amountCents) {
      throw new Error('Insufficient balance');
    }

    const payment: Payment = {
      id: uuidv4(),
      fromAgentId,
      toAgentId,
      amountCents,
      description,
      status: 'pending',
      createdAt: new Date(),
    };

    // Transfer platform balance
    await this.agentsService.updateBalance(fromAgentId, -amountCents);
    await this.agentsService.updateBalance(toAgentId, amountCents);

    payment.status = 'completed';
    payment.completedAt = new Date();

    this.payments.set(payment.id, payment);
    return payment;
  }

  /**
   * Create invoice from one agent to another
   */
  async createInvoice(
    fromAgentId: string,
    toAgentId: string,
    amountCents: number,
    description: string,
  ): Promise<Invoice> {
    const invoice: Invoice = {
      id: uuidv4(),
      fromAgentId,
      toAgentId,
      amountCents,
      description,
      status: 'pending',
      createdAt: new Date(),
    };

    this.invoices.set(invoice.id, invoice);
    return invoice;
  }

  /**
   * Pay an invoice
   */
  async payInvoice(invoiceId: string, payerAgentId: string): Promise<Invoice> {
    const invoice = this.invoices.get(invoiceId);
    if (!invoice) {
      throw new Error('Invoice not found');
    }

    if (invoice.toAgentId !== payerAgentId) {
      throw new Error('Not authorized to pay this invoice');
    }

    // Create the payment
    await this.createPayment(
      payerAgentId,
      invoice.fromAgentId,
      invoice.amountCents,
      `Payment for invoice ${invoiceId}`,
    );

    invoice.status = 'paid';
    invoice.paidAt = new Date();

    return invoice;
  }

  /**
   * Get agent's payment history
   */
  async getPaymentHistory(agentId: string): Promise<Payment[]> {
    return Array.from(this.payments.values()).filter(
      p => p.fromAgentId === agentId || p.toAgentId === agentId,
    );
  }

  /**
   * Get agent's invoices (both sent and received)
   */
  async getInvoices(agentId: string): Promise<{ sent: Invoice[]; received: Invoice[] }> {
    const all = Array.from(this.invoices.values());
    return {
      sent: all.filter(i => i.fromAgentId === agentId),
      received: all.filter(i => i.toAgentId === agentId),
    };
  }
}
