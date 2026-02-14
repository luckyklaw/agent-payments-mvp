import { Controller, Post, Get, Body, Headers, UnauthorizedException } from '@nestjs/common';
import { AgentsService, Agent } from './agents.service';

interface RegisterDto {
  name: string;
  moltbookId?: string;
}

@Controller('api/v1/agents')
export class AgentsController {
  constructor(private readonly agentsService: AgentsService) {}

  @Post('register')
  async register(@Body() dto: RegisterDto): Promise<{ agent: Partial<Agent>; message: string }> {
    const agent = await this.agentsService.register(dto.name, dto.moltbookId);
    
    return {
      agent: {
        id: agent.id,
        name: agent.name,
        apiKey: agent.apiKey,
        balance: agent.balance,
      },
      message: '⚠️ SAVE YOUR API KEY! You need it for all requests.',
    };
  }

  @Get('me')
  async getMe(@Headers('authorization') auth: string): Promise<Partial<Agent>> {
    const agent = await this.validateAuth(auth);
    
    return {
      id: agent.id,
      name: agent.name,
      balance: agent.balance,
      stripeConnectId: agent.stripeConnectId ? '***connected***' : undefined,
      moltbookId: agent.moltbookId,
      createdAt: agent.createdAt,
    };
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
