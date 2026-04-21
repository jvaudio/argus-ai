# Getting Started

This guide walks a brand new user through:

1. Downloading and setting up the project locally
2. Running all services (UI, API, MCP) in development
3. Deploying to a QA Kubernetes environment using Helm and GitLab CI
4. Configuring the MCP server to forward feedback to your AI agent

## Prerequisites

Install these first:

- Node.js 22+
- npm 10+
- Docker
- kubectl
- Helm 3+
- Git
- Access to:
  - GitLab project + container registry
  - Kubernetes QA cluster/namespace
  - PostgreSQL (Cloud SQL or equivalent)
  - AI agent endpoint (Gemini-backed or internal proxy)

## 1) Download the Code

### Option A: Clone from GitLab

```bash
git clone <your-gitlab-repo-url> feedback-platform
cd feedback-platform
```

### Option B: Download ZIP

1. Download project ZIP from your source control
2. Extract to a local folder
3. Open terminal in the extracted folder

## 2) Install Dependencies

From the project root:

```bash
npm install
```

## 3) Configure Local Environment

Create your local environment file from the template:

```bash
cp .env.example .env
```

Edit `.env` and set at least:

- `DATABASE_URL`
- `MCP_DISPATCH_URL` (typically `http://localhost:3100` for local)
- `MCP_DISPATCH_TOKEN`
- `GEMINI_AGENT_ENDPOINT`
- `GEMINI_API_KEY`
- `REQUIRES_SECOND_APPROVER` (`true` or `false`)

### Local database setup

You can use any PostgreSQL instance. Example with Docker:

```bash
docker run --name feedback-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=feedback_platform \
  -p 5432:5432 \
  -d postgres:16
```

Then set in `.env`:

```bash
DATABASE_URL=postgres://postgres:postgres@localhost:5432/feedback_platform
DATABASE_SYNCHRONIZE=true
DATABASE_SSL=false
```

## 4) Run Locally (All Services)

Open three terminals from project root.

### Terminal 1: API

```bash
npm run dev:api
```

### Terminal 2: MCP service

```bash
npm run dev:mcp
```

### Terminal 3: Angular UI

```bash
npm run dev:ui
```

Default local URLs:

- UI: `http://localhost:4200`
- API: `http://localhost:3000/api`
- MCP HTTP: `http://localhost:3100`

## 5) Verify Local Setup

### Health checks

```bash
curl http://localhost:3000/api/healthz
curl http://localhost:3000/api/readyz
curl http://localhost:3100/healthz
curl http://localhost:3100/readyz
```

### Functional smoke test

1. Open UI in browser (`http://localhost:4200`)
2. Click bottom-right toolbar button
3. Select an element on the page
4. Enter feedback and save
5. Confirm marker appears
6. If `REQUIRES_SECOND_APPROVER=true`, verify second user approval flow

## 6) Configure MCP Server to Talk to AI Agent

There are two MCP modes in this project:

- **HTTP dispatch receiver** (`apps/feedback-mcp`): receives dispatch jobs from API and forwards to your AI endpoint
- **MCP stdio server** (`apps/feedback-mcp/src/mcp-server.ts`): exposes `dispatch_feedback` tool for MCP-compatible clients

### A) HTTP dispatch path (used by API outbox)

Set these env vars in MCP service:

- `MCP_DISPATCH_TOKEN` (must match API token)
- `GEMINI_AGENT_ENDPOINT` (your AI agent HTTP endpoint)
- `GEMINI_API_KEY` (if required)

Set API env vars:

- `MCP_DISPATCH_URL=http://<mcp-service-host>:3100`
- `MCP_DISPATCH_TOKEN=<same-token-as-mcp>`

### B) MCP stdio server path (optional direct MCP usage)

Run locally:

```bash
npm run start:mcp -w @feedback-platform/feedback-mcp
```

Tool exposed:

- `dispatch_feedback`

Expected input shape:

- `appKey`
- `pageUrl`
- `comment`
- `element` (object)
- `createdBy`
- optional `approvedBy`

## 7) Build and Validate Before Deployment

```bash
npm run lint
npm run test
npm run build
```

## 8) Prepare QA Deployment Inputs

Before deploying to QA, gather:

- QA namespace name
- Ingress host for QA (example: `feedback-platform.qa.example.com`)
- Container image repository names
- QA PostgreSQL connection string
- MCP dispatch token
- AI endpoint + API key

## 9) Build and Push Images (Manual Path)

```bash
docker build -f apps/feedback-ui/Dockerfile -t <registry>/feedback-ui:<tag> .
docker build -f apps/feedback-api/Dockerfile -t <registry>/feedback-api:<tag> .
docker build -f apps/feedback-mcp/Dockerfile -t <registry>/feedback-mcp:<tag> .

docker push <registry>/feedback-ui:<tag>
docker push <registry>/feedback-api:<tag>
docker push <registry>/feedback-mcp:<tag>
```

## 10) Deploy to QA with Helm

Use the chart in `deploy/helm/feedback-platform`.

Example command:

```bash
helm upgrade --install feedback-platform deploy/helm/feedback-platform \
  --namespace qa --create-namespace \
  --values deploy/helm/feedback-platform/values-staging.yaml \
  --set ingress.host=feedback-platform.qa.example.com \
  --set ui.image.repository=<registry>/feedback-ui \
  --set ui.image.tag=<tag> \
  --set api.image.repository=<registry>/feedback-api \
  --set api.image.tag=<tag> \
  --set mcp.image.repository=<registry>/feedback-mcp \
  --set mcp.image.tag=<tag> \
  --set secrets.databaseUrl='<postgres-qa-url>' \
  --set secrets.mcpDispatchToken='<dispatch-token>' \
  --set secrets.geminiApiKey='<gemini-api-key>' \
  --set secrets.geminiAgentEndpoint='<ai-agent-endpoint>' \
  --set api.env.requiresSecondApprover=true
```

## 11) Deploy Through GitLab CI (Recommended)

This repo includes `.gitlab-ci.yml` with stages:

- `lint`
- `test`
- `build`
- `image`
- `deploy_staging` (can be adapted for QA)

### Required GitLab CI/CD variables

Configure these in project/group settings:

- `STAGING_DATABASE_URL` (or QA variant)
- `STAGING_MCP_DISPATCH_TOKEN`
- `STAGING_GEMINI_API_KEY`
- `STAGING_GEMINI_AGENT_ENDPOINT`

For QA, either:

- Reuse existing deploy job with QA values, or
- Add a dedicated `deploy_qa` job pointing to QA namespace/URL

## 12) Post-Deployment QA Validation

1. Check rollout:

```bash
kubectl -n qa get pods
kubectl -n qa get svc
kubectl -n qa get ingress
```

2. Run health checks via ingress/API service
3. Execute checklist in `docs/staging-qa-checklist.md`
4. Confirm MCP dispatch logs show successful forward to AI endpoint

## 13) Troubleshooting

### UI loads but feedback does not save

- Verify UI runtime config points to correct API URL
- Check browser network calls to `/api/feedback`
- Check API logs for DB/auth errors

### Feedback saved but never reaches AI agent

- Verify `MCP_DISPATCH_URL` and token match between API and MCP
- Check `dispatch_jobs` status in DB
- Check MCP logs for outbound errors to `GEMINI_AGENT_ENDPOINT`

### Second-approver flow behaves unexpectedly

- Confirm `REQUIRES_SECOND_APPROVER` value in deployed config
- Ensure approver identity differs from creator identity

## 14) Next Hardening Steps

- Replace header-based identity with Okta-backed provider
- Add database migrations (if not using synchronize)
- Add dedicated QA and prod Helm values files
- Add alerting for `dispatch_failed` growth and health endpoint failures
