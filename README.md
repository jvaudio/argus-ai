# Argus AI Feedback Platform

Argus AI Feedback Platform is a clean rewrite of the prior prototype as a production-ready stack for enterprise staging use:

- Angular frontend overlay (`apps/feedback-ui`)
- NestJS feedback API (`apps/feedback-api`)
- NestJS dispatch service + MCP stdio server (`apps/feedback-mcp`)
- Shared contracts package (`packages/feedback-contracts`)
- Helm chart + GitLab CI deployment (`deploy/helm/feedback-platform`, `.gitlab-ci.yml`)

## Core Behavior

- Floating bottom-right toolbar for element feedback capture
- Click-to-select element, submit comment, and render numbered markers
- Multi-user shared visibility on the same `appKey + pageUrl`
- Realtime updates through WebSockets
- Configurable approval workflow:
  - `REQUIRES_SECOND_APPROVER=false`: dispatch immediately
  - `REQUIRES_SECOND_APPROVER=true`: second user approval required before dispatch

## Local Development

1. Install dependencies:

```bash
npm install
```

2. Start services (three terminals):

```bash
npm run dev:api
npm run dev:mcp
npm run dev:ui
```

3. Configure environment variables from `.env.example`.

## Environment Variables

Key variables:

- `DATABASE_URL` (Cloud SQL/PostgreSQL)
- `REQUIRES_SECOND_APPROVER` (`true` or `false`)
- `MCP_DISPATCH_URL`, `MCP_DISPATCH_TOKEN`
- `GEMINI_AGENT_ENDPOINT`, `GEMINI_API_KEY`

UI runtime variables are injected by container startup (`runtime-config.js`):

- `FEEDBACK_API_BASE_URL`
- `FEEDBACK_SOCKET_BASE_URL`
- `FEEDBACK_APP_KEY`
- `REQUIRES_SECOND_APPROVER`

## Future Authentication (Okta)

Auth is intentionally disabled in this first cut. The API currently resolves identity from `x-user-id` and keeps auth concerns isolated to a provider seam so an Okta-backed provider can be wired in later without changing domain workflow code.

See `docs/architecture.md` and `docs/operations-runbook.md` for details.
