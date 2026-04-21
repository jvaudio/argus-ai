#!/usr/bin/env sh
set -eu

cat > /usr/share/nginx/html/runtime-config.js <<EOC
window.__FEEDBACK_CONFIG__ = {
  apiBaseUrl: "${FEEDBACK_API_BASE_URL:-/api}",
  socketBaseUrl: "${FEEDBACK_SOCKET_BASE_URL:-/feedback}",
  appKey: "${FEEDBACK_APP_KEY:-staging-demo}",
  requiresSecondApprover: ${REQUIRES_SECOND_APPROVER:-false},
  currentUserId: "${FEEDBACK_USER_ID:-}"
};
EOC

exec "$@"
