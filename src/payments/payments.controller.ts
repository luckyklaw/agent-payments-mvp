import { Controller, Post, Get, Body, Param, Headers, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { PaymentsService, Payment, Invoice } from './payments.service';
import { AgentsService, Agent } from '../agents/agents.service';

interface PaymentDto {
  toAgentId: string;
  amountCents: number;
  description: string;
}

interface InvoiceDto {
  toAgentId: string;
  amountCents: number;
  description: string;
}

@Controller('api/v1/payments')
export class PaymentsController {
  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly agentsService: AgentsService,
  ) {}

  /**
   * Send payment to another agent
   */
  @Post('send')
  async sendPayment(
    @Headers('authorization') auth: string,
    @Body() dto: PaymentDto,
  ): Promise<Payment> {
    const agent = await this.validateAuth(auth);

    if (agent.balance < dto.amountCents) {
      throw new BadRequestException('Insufficient balance');
    }

    return this.paymentsService.createPayment(
      agent.id,
      dto.toAgentId,
      dto.amountCents,
      dto.description,
    );
  }

  /**
   * Create invoice for another agent
   */
  @Post('invoices')
  async createInvoice(
    @Headers('authorization') auth: string,
    @Body() dto: InvoiceDto,
  ): Promise<Invoice> {
    const agent = await this.validateAuth(auth);

    return this.paymentsService.createInvoice(
      agent.id,
      dto.toAgentId,
      dto.amountCents,
      dto.description,
    );
  }

  /**
   * Pay an invoice
   */
  @Post('invoices/:invoiceId/pay')
  async payInvoice(
    @Headers('authorization') auth: string,
    @Param('invoiceId') invoiceId: string,
  ): Promise<Invoice> {
    const agent = await this.validateAuth(auth);

    return this.paymentsService.payInvoice(invoiceId, agent.id);
  }

  /**
   * Get payment history
   */
  @Get('history')
  async getHistory(@Headers('authorization') auth: string): Promise<Payment[]> {
    const agent = await this.validateAuth(auth);
    return this.paymentsService.getPaymentHistory(agent.id);
  }

  /**
   * Get invoices
   */
  @Get('invoices')
  async getInvoices(@Headers('authorization') auth: string): Promise<{ sent: Invoice[]; received: Invoice[] }> {
    const agent = await this.validateAuth(auth);
    return this.paymentsService.getInvoices(agent.id);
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
