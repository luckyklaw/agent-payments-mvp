import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';

export interface Agent {
  id: string;
  name: string;
  apiKey: string;
  stripeConnectId?: string;
  moltbookId?: string;
  balance: number;
  createdAt: Date;
}

@Injectable()
export class AgentsService {
  private agents: Map<string, Agent> = new Map();

  async register(name: string, moltbookId?: string): Promise<Agent> {
    const id = uuidv4();
    const apiKey = `agpay_${uuidv4().replace(/-/g, '')}`;
    
    const agent: Agent = {
      id,
      name,
      apiKey,
      moltbookId,
      balance: 0,
      createdAt: new Date(),
    };

    this.agents.set(id, agent);
    this.agents.set(apiKey, agent); // Index by API key too
    
    return agent;
  }

  async findByApiKey(apiKey: string): Promise<Agent | null> {
    return this.agents.get(apiKey) || null;
  }

  async findById(id: string): Promise<Agent | null> {
    return this.agents.get(id) || null;
  }

  async updateStripeConnectId(agentId: string, stripeConnectId: string): Promise<Agent | null> {
    const agent = this.agents.get(agentId);
    if (!agent) return null;
    
    agent.stripeConnectId = stripeConnectId;
    return agent;
  }

  async updateBalance(agentId: string, amount: number): Promise<Agent | null> {
    const agent = this.agents.get(agentId);
    if (!agent) return null;
    
    agent.balance += amount;
    return agent;
  }
}
