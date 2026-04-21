# Staging QA Checklist

## Deployment Validation

- [ ] Helm release deploys all three components (`ui`, `api`, `mcp`)
- [ ] `/api/healthz` and `/api/readyz` return 200
- [ ] `/healthz` and `/readyz` on MCP return 200
- [ ] UI is reachable at staging ingress URL

## Feedback Capture

- [ ] Toolbar appears in bottom-right corner
- [ ] Toolbar expands/collapses and retains dark pill styling
- [ ] Capture mode allows selecting arbitrary page elements
- [ ] Marker appears with numeric identifier after submission

## Shared Visibility

- [ ] Two distinct users on same app/page see feedback markers
- [ ] Realtime update appears without manual refresh

## Approval Modes

### Immediate mode (`REQUIRES_SECOND_APPROVER=false`)

- [ ] Submission immediately transitions toward dispatch
- [ ] Dispatch job status eventually reaches `dispatched`

### Two-step mode (`REQUIRES_SECOND_APPROVER=true`)

- [ ] Creator cannot self-approve
- [ ] Different user can approve pending feedback
- [ ] Dispatch occurs only after valid second approval

## Dispatch + Gemini

- [ ] MCP receives dispatch payloads from API
- [ ] Gemini endpoint receives normalized payload
- [ ] Failed dispatches retry and eventually mark `dispatch_failed` after retry limit
