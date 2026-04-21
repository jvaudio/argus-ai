# Operations Runbook

## Rollout

1. Build/push images for ui/api/mcp.
2. Deploy with Helm chart in `deploy/helm/feedback-platform`.
3. Set secrets for DB and Gemini integration.
4. Set `REQUIRES_SECOND_APPROVER` for target environment.

## Key Observability Points

- API health:
  - `GET /api/healthz`
  - `GET /api/readyz` (includes dispatch queue counts)
- MCP health:
  - `GET /healthz`
  - `GET /readyz`
- DB tables:
  - `feedback_items`
  - `feedback_events`
  - `dispatch_jobs`

## Common Issues

### No feedback appears in UI

- Verify `FEEDBACK_API_BASE_URL` and `FEEDBACK_SOCKET_BASE_URL` in runtime-config.
- Confirm websocket connection to `/feedback`.

### Dispatch stuck in pending

- Verify `MCP_DISPATCH_URL` and `MCP_DISPATCH_TOKEN` in API env.
- Check MCP logs and `GEMINI_AGENT_ENDPOINT` reachability.

### Approval action rejected

- In two-step mode, approver must not equal creator.

## MCP Server Usage

The MCP stdio tool entrypoint is:

```bash
npm run start:mcp -w @feedback-platform/feedback-mcp
```

Tool exposed:

- `dispatch_feedback`
