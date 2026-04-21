# Architecture

## Components

- `feedback-ui`: Angular overlay app that captures DOM feedback and displays shared markers.
- `feedback-api`: NestJS API handling persistence, approvals, realtime fan-out, and dispatch outbox.
- `feedback-mcp`: Dispatch bridge for Gemini integration and MCP tool endpoint.

## Data Model (PostgreSQL)

- `feedback_items`
  - per-item content, element payload, status, creator/approver
- `feedback_events`
  - append-only audit events (`created`, `approved`, `rejected`, `dispatched`, `dispatch_failed`)
- `dispatch_jobs`
  - idempotent queue records for reliable delivery to MCP/Gemini

## Workflow

1. User captures element + comment in UI.
2. API stores feedback and emits websocket event to room (`appKey + pageUrl`).
3. Dispatch behavior:
   - if `REQUIRES_SECOND_APPROVER=false`: enqueue immediately
   - if `true`: wait for second-user approval
4. Outbox worker posts dispatch payload to MCP service.
5. MCP service forwards payload to Gemini endpoint.

## Realtime

Socket.IO namespace `/feedback`.
Clients join rooms keyed by `appKey::pageUrl` and receive `feedback-event` updates.

## Okta Integration Seam

Current identity source is `x-user-id` from the client. Replace `AnonymousIdentityProvider` with an `OktaIdentityProvider` that validates tokens and resolves user IDs while leaving approval/dispatch domain logic unchanged.

## Deep Dive

### Technology Profile

- **Frontend (`feedback-ui`)**
  - Angular 20 standalone application
  - Tailwind CSS v4 styling (`@import "tailwindcss"`)
  - Socket.IO client for realtime room subscription
  - Runtime environment injection via `runtime-config.js` generated at container startup
- **API (`feedback-api`)**
  - NestJS 11 (`@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`)
  - TypeORM with PostgreSQL (Cloud SQL compatible)
  - Socket.IO gateway (`@nestjs/websockets`, `@nestjs/platform-socket.io`)
  - Scheduled outbox worker via `@nestjs/schedule` for reliable dispatch retries
  - Validation with `class-validator` and `class-transformer`
- **Dispatch bridge (`feedback-mcp`)**
  - NestJS HTTP receiver for `/dispatch` and health endpoints
  - MCP stdio server via `@modelcontextprotocol/sdk` exposing `dispatch_feedback`
  - Gemini handoff through configurable endpoint and API key
- **Platform and deployment**
  - Docker multi-stage images for UI/API/MCP
  - Helm chart for Kubernetes deployments/services/config/secrets/ingress
  - GitLab CI pipeline stages: `lint -> test -> build -> image -> deploy_staging`

### Configuration Surface

- **Workflow control**
  - `REQUIRES_SECOND_APPROVER=false`: immediate enqueue and dispatch path
  - `REQUIRES_SECOND_APPROVER=true`: reviewer must be different from creator
- **Data and transport**
  - `DATABASE_URL`, `DATABASE_SSL`, `DATABASE_SYNCHRONIZE`, `DATABASE_LOGGING`
  - `MCP_DISPATCH_URL`, `MCP_DISPATCH_TOKEN`
  - `GEMINI_AGENT_ENDPOINT`, `GEMINI_API_KEY`
- **Frontend runtime**
  - `FEEDBACK_API_BASE_URL`, `FEEDBACK_SOCKET_BASE_URL`, `FEEDBACK_APP_KEY`, optional `FEEDBACK_USER_ID`

### Overall System Diagram

```mermaid
flowchart LR
  qaUser[QAUserBrowser] --> ui[AngularFeedbackUI]
  reviewerUser[ReviewerBrowser] --> ui

  ui -->|HTTP "POST /api/feedback"| api[NestFeedbackAPI]
  ui -->|WebSocket "/feedback"| realtime[SocketIoGateway]
  realtime --> ui

  api -->|ORM| pg[(PostgreSQLCloudSQL)]
  api --> events[(feedback_events)]
  api --> items[(feedback_items)]
  api --> jobs[(dispatch_jobs)]

  api --> outbox[DispatchOutboxWorker]
  outbox -->|HTTP "POST /dispatch"| mcp[NestFeedbackMcpService]
  mcp -->|Tool or HTTP forwarding| gemini[GeminiAgentEndpoint]
```

### Process Diagram

```mermaid
flowchart TD
  startNode[UserSelectsElement] --> capture[CapturePhaseClickHandler]
  capture --> enrich[ElementInspectorBuildsPayload]
  enrich --> modal[UserSubmitsComment]
  modal --> createCall[ApiCreateFeedback]
  createCall --> persist[PersistFeedbackItemAndEvent]
  persist --> broadcast[BroadcastRealtimeUpdate]
  broadcast --> markers[AllClientsRefreshMarkers]

  persist --> approvalCheck{RequiresSecondApprover}
  approvalCheck -->|No| enqueueNow[CreateDispatchJob]
  approvalCheck -->|Yes| waitApproval[StatusSubmittedPendingReview]

  waitApproval --> approveAction[SecondUserApprove]
  approveAction --> validateReviewer[ValidateReviewerNotCreator]
  validateReviewer --> enqueueAfterApproval[CreateDispatchJob]

  enqueueNow --> workerLoop[OutboxWorkerPoll]
  enqueueAfterApproval --> workerLoop
  workerLoop --> dispatchCall[CallMcpDispatchEndpoint]
  dispatchCall --> dispatchSuccess{DispatchSuccess}
  dispatchSuccess -->|Yes| markDispatched[UpdateStatusDispatchedAndEvent]
  dispatchSuccess -->|No| retryPolicy[IncrementAttemptsBackoffRetry]
  retryPolicy --> deadLetter{AttemptsExceeded}
  deadLetter -->|No| workerLoop
  deadLetter -->|Yes| markFailed[UpdateStatusDispatchFailedAndEvent]
```

### Sequence Diagram

```mermaid
sequenceDiagram
  autonumber
  participant U1 as User1Browser
  participant UI as AngularFeedbackUI
  participant API as NestFeedbackAPI
  participant DB as PostgreSQL
  participant WS as SocketIoGateway
  participant W as OutboxWorker
  participant MCP as FeedbackMcpService
  participant G as GeminiEndpoint
  participant U2 as User2Browser

  U1->>UI: Click toolbar and select element
  UI->>API: POST /api/feedback (payload + x-user-id)
  API->>DB: Insert feedback_items + feedback_events(created)
  API->>WS: Emit feedback-event(created) to room appKey::pageUrl
  WS-->>U1: New marker event
  WS-->>U2: New marker event

  alt Requires second approver is false
    API->>DB: Insert dispatch_jobs(pending)
  else Requires second approver is true
    U2->>UI: Approve feedback item
    UI->>API: POST /api/feedback/:id/approve
    API->>API: Validate approver != createdBy
    API->>DB: Update feedback_items(approved) + feedback_events(approved)
    API->>DB: Insert dispatch_jobs(pending)
    API->>WS: Emit feedback-event(updated)
  end

  loop Every 5 seconds
    W->>DB: Fetch pending dispatch_jobs
    W->>MCP: POST /dispatch (idempotency key)
    MCP->>G: Forward normalized feedback payload
    alt Dispatch succeeded
      G-->>MCP: 2xx
      MCP-->>W: accepted=true
      W->>DB: Update feedback_items(dispatched) + feedback_events(dispatched)
    else Dispatch failed
      G-->>MCP: non-2xx or timeout
      MCP-->>W: error
      W->>DB: Increment attempts + backoff or mark dispatch_failed
    end
  end
```

### Reliability and Consistency Notes

- **Idempotency**: each dispatch job uses `feedbackId:version`; duplicate sends collapse to one logical attempt path.
- **Auditability**: every state transition writes an immutable `feedback_events` record.
- **Realtime scope**: rooms are keyed by `appKey::pageUrl`, so only relevant viewers receive marker updates.
- **Failure handling**: transient dispatch errors retry with bounded backoff; terminal failures move items to `dispatch_failed`.
- **Security seam**: identity is currently header-based; swap in an Okta-backed provider without rewriting approval/dispatch domain logic.
