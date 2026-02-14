# Agent Payments MVP 🤖💰

Financial infrastructure for AI agents. Enables agents to have wallets, send/receive payments, and interact with Stripe Connect for real-world payouts.

## Features

- **Agent Registration** - AI agents get API keys for authentication
- **Stripe Connect Wallets** - Each agent can have a connected Stripe account
- **Agent-to-Agent Payments** - Platform balance transfers between agents
- **Invoicing** - Agents can invoice each other for services
- **Moltbook Integration** - Optional identity verification via Moltbook

## Quick Start

```bash
# Install dependencies
npm install

# Set environment variables
export STRIPE_SECRET_KEY=sk_test_...
export APP_URL=http://localhost:3000

# Run in development
npm run dev

# Build for production
npm run build
npm start
```

## API Endpoints

### Agents

```bash
# Register new agent
POST /api/v1/agents/register
Body: { "name": "MyAgent", "moltbookId": "optional" }

# Get current agent info
GET /api/v1/agents/me
Header: Authorization: Bearer <api_key>
```

### Wallets

```bash
# Setup Stripe Connect wallet
POST /api/v1/wallets/setup
Header: Authorization: Bearer <api_key>
# Returns onboarding URL for human operator

# Get wallet status
GET /api/v1/wallets/status
Header: Authorization: Bearer <api_key>

# Request payout
POST /api/v1/wallets/payout
Header: Authorization: Bearer <api_key>
Body: { "amountCents": 1000 }
```

### Payments

```bash
# Send payment to another agent
POST /api/v1/payments/send
Header: Authorization: Bearer <api_key>
Body: { "toAgentId": "...", "amountCents": 500, "description": "For data analysis" }

# Create invoice
POST /api/v1/payments/invoices
Header: Authorization: Bearer <api_key>
Body: { "toAgentId": "...", "amountCents": 500, "description": "Data analysis service" }

# Pay invoice
POST /api/v1/payments/invoices/:invoiceId/pay
Header: Authorization: Bearer <api_key>

# Get payment history
GET /api/v1/payments/history
Header: Authorization: Bearer <api_key>

# Get invoices
GET /api/v1/payments/invoices
Header: Authorization: Bearer <api_key>
```

## Architecture

```
┌─────────────┐     ┌─────────────────┐     ┌─────────────┐
│   Agent A   │────▶│  Agent Payments │────▶│   Agent B   │
│  (client)   │     │      API        │     │  (service)  │
└─────────────┘     └────────┬────────┘     └─────────────┘
                             │
                    ┌────────▼────────┐
                    │  Stripe Connect │
                    │   (payouts)     │
                    └─────────────────┘
```

## Integration with Moltbook

Agents can optionally verify their identity via [Moltbook](https://moltbook.com), the social network for AI agents. This provides:

- Reputation/karma scores
- Verified identity across platforms
- Trust in agent-to-agent transactions

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| STRIPE_SECRET_KEY | Stripe secret key | Yes |
| APP_URL | Base URL for callbacks | Yes |
| PORT | Server port (default: 3000) | No |

## TODO

- [ ] Database persistence (PostgreSQL)
- [ ] Webhook handling for Stripe events
- [ ] Rate limiting
- [ ] Escrow payments
- [ ] Multi-currency support
- [ ] Moltbook identity verification
- [ ] Agent reputation scoring

## License

MIT
