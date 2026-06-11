#!/usr/bin/env bash
# self-scan-gate.sh
# Local pre-deploy script: runs ScanoraAI against its own production URL
# and exits 1 if the overall score is below MIN_SCORE.
#
# Usage:
#   chmod +x scripts/self-scan-gate.sh
#   SCANORA_CI_API_KEY=<key> ./scripts/self-scan-gate.sh
#   SCANORA_CI_API_KEY=<key> MIN_SCORE=90 ./scripts/self-scan-gate.sh

set -euo pipefail

TARGET="${TARGET_URL:-https://scanoraai.com}"
MIN_SCORE="${MIN_SCORE:-95}"
API_KEY="${SCANORA_CI_API_KEY:-}"
MAX_WAIT=600
INTERVAL=15

if [ -z "$API_KEY" ]; then
  echo "ERROR: SCANORA_CI_API_KEY environment variable is required."
  exit 1
fi

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo " ScanoraAI Self-Scan Gate"
echo " Target : $TARGET"
echo " Min score : $MIN_SCORE / 100"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ── 1. Start audit ──────────────────────────────────────────────────────────
RESPONSE=$(curl -sS -X POST \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $API_KEY" \
  -d "{\"url\": \"$TARGET\", \"mode\": \"full\", \"source\": \"ci-self-scan\"}" \
  "$TARGET/api/audit/start")

echo "Start response: $RESPONSE"
AUDIT_ID=$(echo "$RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin).get('auditId',''))" 2>/dev/null || echo "")

if [ -z "$AUDIT_ID" ]; then
  echo "ERROR: Failed to start audit — no auditId in response."
  exit 1
fi

echo "Audit started: $AUDIT_ID"

# ── 2. Poll until complete ───────────────────────────────────────────────────
ELAPSED=0
SCORE=""

while [ $ELAPSED -lt $MAX_WAIT ]; do
  STATUS_RESP=$(curl -sS \
    -H "Authorization: Bearer $API_KEY" \
    "$TARGET/api/audit/$AUDIT_ID/status")

  STATUS=$(echo "$STATUS_RESP" | python3 -c "import sys,json; print(json.load(sys.stdin).get('status',''))" 2>/dev/null || echo "unknown")
  echo "[${ELAPSED}s] Status: $STATUS"

  if [ "$STATUS" = "complete" ] || [ "$STATUS" = "done" ]; then
    SCORE=$(echo "$STATUS_RESP" | python3 -c \
      "import sys,json; d=json.load(sys.stdin); print(d.get('overallScore', d.get('score', 0)))" 2>/dev/null || echo "0")
    echo "Audit complete. Overall score: $SCORE"
    break
  fi

  if [ "$STATUS" = "error" ] || [ "$STATUS" = "failed" ]; then
    echo "ERROR: Audit failed with status: $STATUS"
    exit 1
  fi

  sleep $INTERVAL
  ELAPSED=$((ELAPSED + INTERVAL))
done

if [ $ELAPSED -ge $MAX_WAIT ]; then
  echo "ERROR: Audit timed out after ${MAX_WAIT}s."
  exit 1
fi

# ── 3. Enforce minimum score ────────────────────────────────────────────────
python3 -c "
import sys
score = float('$SCORE')
min_score = float('$MIN_SCORE')
print(f'Final score  : {score}/100')
print(f'Required min : {min_score}/100')
if score < min_score:
    print(f'FAIL: Score {score} is below the minimum of {min_score}.')
    print('We require scanoraai.com to score at least {min_score} on its own engine.')
    sys.exit(1)
else:
    print(f'PASS: {score} >= {min_score}. Ready to ship.')
"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
