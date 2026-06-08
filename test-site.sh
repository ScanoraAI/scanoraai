#!/bin/bash
# ─────────────────────────────────────────────────────────────────────────────
# ScanoraAI Full Site Health Test
# Run on the server: bash ~/test-site.sh
# ─────────────────────────────────────────────────────────────────────────────

BASE="https://scanoraai.com"
ADMIN_EMAIL="admin@scanoraai.com"
ADMIN_PASS="Naami@3952"
USER_EMAIL="imaandanish@outlook.com"
USER_PASS="Danger@11"
TEST_URL="https://scanoraai.com"

# Temp cookie jars — cleaned up on exit
ADMIN_JAR=$(mktemp /tmp/scanora-admin-XXXXXX.txt)
USER_JAR=$(mktemp /tmp/scanora-user-XXXXXX.txt)
trap 'rm -f "$ADMIN_JAR" "$USER_JAR"' EXIT

PASS=0; FAIL=0; WARN=0

# ── Colours ───────────────────────────────────────────────────────────────────
GREEN='\033[0;32m'; RED='\033[0;31m'; YELLOW='\033[1;33m'
CYAN='\033[0;36m'; BOLD='\033[1m'; NC='\033[0m'

pass()    { echo -e "  ${GREEN}✔ PASS${NC}  $1"; ((PASS++)); }
fail()    { echo -e "  ${RED}✘ FAIL${NC}  $1"; ((FAIL++)); }
warn()    { echo -e "  ${YELLOW}⚠ WARN${NC}  $1"; ((WARN++)); }
section() { echo -e "\n${CYAN}${BOLD}▶ $1${NC}"; }

# ── Helpers ───────────────────────────────────────────────────────────────────
# http_code URL [extra curl args...]
http_code() {
  local url="$1"; shift
  curl -s -o /dev/null -w "%{http_code}" "$url" "$@" | tr -d '\r'
}

# json_post URL [extra curl args...]
json_post() {
  local url="$1"; shift
  curl -s -X POST "$url" \
    -H "Content-Type: application/json" \
    -H "Origin: $BASE" "$@"
}

check_page() {
  local label="$1" url="$2" expected="${3:-200}"
  local code; code=$(http_code "$url")
  if [ "$code" = "$expected" ]; then
    pass "$label ($code)"
  else
    fail "$label — expected $expected, got $code"
  fi
}

# Sign in with cookie jar; sets USER_ID as side-effect for user login
cookie_sign_in() {
  local jar="$1" email="$2" pass="$3"
  local resp
  resp=$(curl -s -X POST "$BASE/api/auth/sign-in/email" \
    -H "Content-Type: application/json" \
    -H "Origin: $BASE" \
    -c "$jar" -b "$jar" \
    -d "{\"email\":\"$email\",\"password\":\"$pass\"}")
  echo "$resp"
}

# ─────────────────────────────────────────────────────────────────────────────
echo -e "\n${BOLD}ScanoraAI Site Health Test${NC} — $(date)"
echo "Base URL: $BASE"
echo "────────────────────────────────────────────────────────────"

# ══════════════════════════════════════════════════════════════════════════════
section "1. Core Pages"
# ══════════════════════════════════════════════════════════════════════════════
for path in "/" "/pricing" "/about" "/contact" "/methodology" "/transparency" \
            "/privacy" "/terms" "/guarantee" "/reliability" \
            "/forgot-password" "/reset-password"; do
  check_page "$path" "$BASE$path" 200
done
# SPA catch-all intentionally returns 200 for unknown routes (client renders 404)
code=$(http_code "$BASE/404-test-page")
if [ "$code" = "200" ]; then
  warn "/404-test-page returns 200 (SPA catch-all — expected)"
else
  pass "/404-test-page returns $code"
fi

# ══════════════════════════════════════════════════════════════════════════════
section "2. Health & Status Endpoints"
# ══════════════════════════════════════════════════════════════════════════════
check_page "GET /api/health"                          "$BASE/api/health"
check_page "GET /api/lighthouse-status"               "$BASE/api/lighthouse-status"
check_page "GET /api/stats/audits"                    "$BASE/api/stats/audits"
check_page "GET /api/transparency"                    "$BASE/api/transparency"
check_page "GET /.well-known/audit-methodology.json"  "$BASE/.well-known/audit-methodology.json"

# ══════════════════════════════════════════════════════════════════════════════
section "3. Endpoint 404 Smoke Test (route registration check)"
# ══════════════════════════════════════════════════════════════════════════════
# These must exist (not 404). We don't check auth here — 401/403/400/200 all mean
# the route is registered. Only 404 means the route is missing.
SMOKE_ENDPOINTS=(
  "GET   /api/health"
  "GET   /api/stats/audits"
  "GET   /api/transparency"
  "GET   /api/schedules"
  "POST  /api/schedules"
  "GET   /api/my/profile"
  "GET   /api/my/audits"
  "GET   /api/my/orders"
  "GET   /api/my/sessions"
  "POST  /api/audit"
  "POST  /api/contact"
  "POST  /api/newsletter/subscribe"
  "POST  /api/razorpay/create-order"
  "POST  /api/auth/sign-in/email"
  "POST  /api/auth/forget-password"
  "POST  /api/auth/send-verification-email"
  "GET   /api/admin/dashboard"
  "GET   /api/admin/users"
  "GET   /api/admin/orders"
  "GET   /api/admin/subscribers"
  "GET   /api/admin/audit-log"
  "GET   /api/admin/database"
)
for entry in "${SMOKE_ENDPOINTS[@]}"; do
  method=$(echo "$entry" | awk '{print $1}')
  ep=$(echo "$entry" | awk '{print $2}')
  if [ "$method" = "POST" ]; then
    code=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE$ep" \
      -H "Content-Type: application/json" -d '{}')
  else
    code=$(http_code "$BASE$ep")
  fi
  if [ "$code" = "404" ]; then
    fail "$method $ep — ROUTE MISSING (404)"
  else
    pass "$method $ep — registered ($code)"
  fi
done

# ══════════════════════════════════════════════════════════════════════════════
section "4. Auth — Sign In (cookie-based)"
# ══════════════════════════════════════════════════════════════════════════════

# Admin
ADMIN_RESP=$(cookie_sign_in "$ADMIN_JAR" "$ADMIN_EMAIL" "$ADMIN_PASS")
ADMIN_ID=$(echo "$ADMIN_RESP" | python3 -c \
  "import sys,json; d=json.load(sys.stdin); print(d.get('user',{}).get('id',''))" 2>/dev/null)
[ -n "$ADMIN_ID" ] \
  && pass "Admin sign-in (id: $ADMIN_ID)" \
  || fail "Admin sign-in — response: $ADMIN_RESP"

# User
USER_RESP=$(cookie_sign_in "$USER_JAR" "$USER_EMAIL" "$USER_PASS")
USER_ID=$(echo "$USER_RESP" | python3 -c \
  "import sys,json; d=json.load(sys.stdin); print(d.get('user',{}).get('id',''))" 2>/dev/null)
[ -n "$USER_ID" ] \
  && pass "User sign-in (id: $USER_ID)" \
  || fail "User sign-in — response: $USER_RESP"

# Wrong password
WRONG_RESP=$(json_post "$BASE/api/auth/sign-in/email" \
  -d "{\"email\":\"nouser_$(date +%s)@devnull.invalid\",\"password\":\"wrongpass\"}")
WRONG_CODE=$(echo "$WRONG_RESP" | python3 -c \
  "import sys,json; d=json.load(sys.stdin); print(d.get('code',''))" 2>/dev/null)
WRONG_MSG=$(echo "$WRONG_RESP" | python3 -c \
  "import sys,json; d=json.load(sys.stdin); print(d.get('message',''))" 2>/dev/null)
if [ "$WRONG_CODE" = "INVALID_EMAIL_OR_PASSWORD" ]; then
  pass "Wrong password rejected correctly"
elif echo "$WRONG_MSG" | grep -qi "too many\|rate"; then
  warn "Wrong password test rate-limited (auth rate limiter working)"
else
  fail "Wrong password — unexpected response: $WRONG_RESP"
fi

# ══════════════════════════════════════════════════════════════════════════════
section "5. Auth — Forgot Password & Email Verification"
# ══════════════════════════════════════════════════════════════════════════════
FP_RESP=$(json_post "$BASE/api/auth/forget-password" \
  -d "{\"email\":\"$USER_EMAIL\",\"redirectTo\":\"$BASE/reset-password\"}")
FP_OK=$(echo "$FP_RESP" | python3 -c \
  "import sys,json; d=json.load(sys.stdin); print(d.get('success',''))" 2>/dev/null)
{ [ "$FP_OK" = "True" ] || [ "$FP_OK" = "true" ]; } \
  && pass "Forgot password email triggered" \
  || fail "Forgot password — response: $FP_RESP"

# Verify email endpoint
VE_RESP=$(json_post "$BASE/api/auth/send-verification-email" \
  -b "$USER_JAR" -c "$USER_JAR" \
  -d "{\"email\":\"$USER_EMAIL\"}")
VE_OK=$(echo "$VE_RESP" | python3 -c \
  "import sys,json; d=json.load(sys.stdin); print(d.get('status',''))" 2>/dev/null)
{ [ "$VE_OK" = "True" ] || [ "$VE_OK" = "true" ]; } \
  && pass "Send verification email triggered" \
  || fail "Send verification email — response: $VE_RESP"

# ══════════════════════════════════════════════════════════════════════════════
section "6. My Profile (authenticated via cookie)"
# ══════════════════════════════════════════════════════════════════════════════
if [ -n "$USER_ID" ]; then
  for ep in "/api/my/profile" "/api/my/sessions" "/api/my/audits" "/api/my/orders"; do
    code=$(http_code "$BASE$ep" -b "$USER_JAR")
    [ "$code" = "200" ] \
      && pass "GET $ep" \
      || fail "GET $ep — got $code"
  done

  # Schedules (authenticated)
  SCHED_CODE=$(http_code "$BASE/api/schedules" -b "$USER_JAR")
  [ "$SCHED_CODE" = "200" ] \
    && pass "GET /api/schedules (authenticated)" \
    || fail "GET /api/schedules — got $SCHED_CODE"
else
  warn "Skipping profile tests — no user session"
fi

# ══════════════════════════════════════════════════════════════════════════════
section "7. Admin Endpoints (authenticated via cookie)"
# ══════════════════════════════════════════════════════════════════════════════
if [ -n "$ADMIN_ID" ]; then
  for ep in "/api/admin/dashboard" "/api/admin/orders" "/api/admin/users" \
            "/api/admin/subscribers" "/api/admin/audit-log" "/api/admin/database"; do
    code=$(http_code "$BASE$ep" -b "$ADMIN_JAR")
    [ "$code" = "200" ] \
      && pass "GET $ep" \
      || fail "GET $ep — got $code"
  done

  # Non-admin should be rejected
  if [ -n "$USER_ID" ]; then
    UNAUTH=$(http_code "$BASE/api/admin/dashboard" -b "$USER_JAR")
    { [ "$UNAUTH" = "403" ] || [ "$UNAUTH" = "401" ]; } \
      && pass "Admin endpoint rejects non-admin ($UNAUTH)" \
      || fail "Admin endpoint should reject non-admin — got $UNAUTH"
  fi
else
  warn "Skipping admin tests — no admin session"
fi

# ══════════════════════════════════════════════════════════════════════════════
section "8. Newsletter Subscribe"
# ══════════════════════════════════════════════════════════════════════════════
NL_RESP=$(json_post "$BASE/api/newsletter/subscribe" \
  -d '{"email":"healthtest_'"$(date +%s)"'@test.com"}')
NL_OK=$(echo "$NL_RESP" | python3 -c \
  "import sys,json; d=json.load(sys.stdin); print(d.get('ok',''))" 2>/dev/null)
{ [ "$NL_OK" = "True" ] || [ "$NL_OK" = "true" ]; } \
  && pass "Newsletter subscribe" \
  || fail "Newsletter subscribe — response: $NL_RESP"

NL_DUP=$(json_post "$BASE/api/newsletter/subscribe" \
  -d '{"email":"admin@scanoraai.com"}')
NL_DUP_MSG=$(echo "$NL_DUP" | python3 -c \
  "import sys,json; d=json.load(sys.stdin); print(d.get('message',''))" 2>/dev/null)
echo "$NL_DUP_MSG" | grep -qi "already" \
  && pass "Newsletter duplicate handled gracefully" \
  || warn "Newsletter duplicate — response: $NL_DUP"

# ══════════════════════════════════════════════════════════════════════════════
section "9. Contact Form"
# ══════════════════════════════════════════════════════════════════════════════
CONTACT_RESP=$(json_post "$BASE/api/contact" \
  -d '{"name":"Health Test","email":"healthtest@test.com","message":"Automated health check — ignore this.","reason":"general"}')
CONTACT_OK=$(echo "$CONTACT_RESP" | python3 -c \
  "import sys,json; d=json.load(sys.stdin); print(d.get('success',''))" 2>/dev/null)
{ [ "$CONTACT_OK" = "True" ] || [ "$CONTACT_OK" = "true" ]; } \
  && pass "Contact form submission" \
  || warn "Contact form — response: $CONTACT_RESP"

# ══════════════════════════════════════════════════════════════════════════════
section "10. Audit — Submit & Poll"
# ══════════════════════════════════════════════════════════════════════════════
echo "  Submitting audit for $TEST_URL (this takes ~30s)..."

AUDIT_RESP=$(json_post "$BASE/api/audit" \
  -b "$USER_JAR" -c "$USER_JAR" \
  -d "{\"url\":\"$TEST_URL\"}")
JOB_ID=$(echo "$AUDIT_RESP" | python3 -c \
  "import sys,json; d=json.load(sys.stdin); print(d.get('jobId',''))" 2>/dev/null)

if [ -n "$JOB_ID" ]; then
  pass "Audit job created (jobId: $JOB_ID)"

  # Poll /api/audit/:id (not /api/audit?jobId=)
  AUDIT_STATUS=""
  for i in $(seq 1 18); do
    sleep 5
    STATUS_RESP=$(curl -s "$BASE/api/audit/$JOB_ID" -b "$USER_JAR")
    AUDIT_STATUS=$(echo "$STATUS_RESP" | python3 -c \
      "import sys,json; d=json.load(sys.stdin); print(d.get('status',''))" 2>/dev/null)
    echo "  Polling ($((i*5))s)... status: $AUDIT_STATUS"
    { [ "$AUDIT_STATUS" = "done" ] || [ "$AUDIT_STATUS" = "error" ]; } && break
  done

  if [ "$AUDIT_STATUS" = "done" ]; then
    pass "Audit completed successfully"
    AUDIT_ID=$(echo "$STATUS_RESP" | python3 -c \
      "import sys,json; d=json.load(sys.stdin); print(d.get('auditId','') or d.get('report',{}).get('auditId','') or d.get('id',''))" 2>/dev/null)
    if [ -n "$AUDIT_ID" ]; then
      pass "Audit has auditId: $AUDIT_ID"
      REPORT_CODE=$(http_code "$BASE/api/report/$AUDIT_ID")
      [ "$REPORT_CODE" = "200" ] \
        && pass "GET /api/report/$AUDIT_ID" \
        || fail "GET /api/report/$AUDIT_ID — got $REPORT_CODE"
    else
      warn "No auditId in response"
    fi
  elif [ "$AUDIT_STATUS" = "error" ]; then
    AUDIT_ERR=$(echo "$STATUS_RESP" | python3 -c \
      "import sys,json; d=json.load(sys.stdin); print(d.get('error',''))" 2>/dev/null)
    fail "Audit failed — $AUDIT_ERR"
  else
    warn "Audit still running after 90s (status: $AUDIT_STATUS)"
  fi
else
  fail "Audit job not created — response: $AUDIT_RESP"
fi

# ══════════════════════════════════════════════════════════════════════════════
section "11. DB — userId attached to audit"
# ══════════════════════════════════════════════════════════════════════════════
if [ -n "$USER_ID" ]; then
  DB_COUNT=$(mysql -u scanoraai -pNaami@3952 scanoraai -sN \
    -e "SELECT COUNT(*) FROM audit_results WHERE user_id = '$USER_ID';" 2>/dev/null)
  [ "$DB_COUNT" -gt "0" ] 2>/dev/null \
    && pass "audit_results has $DB_COUNT row(s) with userId attached" \
    || fail "No audit_results rows for user $USER_ID (userId not being saved)"
else
  warn "Skipping DB check — no user ID"
fi

# ══════════════════════════════════════════════════════════════════════════════
section "12. Razorpay — Create Order"
# ══════════════════════════════════════════════════════════════════════════════
RZP_RESP=$(json_post "$BASE/api/razorpay/create-order" \
  -b "$USER_JAR" -c "$USER_JAR" \
  -d '{"amount":9900,"currency":"INR","planName":"Instant Audit","siteUrl":"https://example.com"}')
RZP_ID=$(echo "$RZP_RESP" | python3 -c \
  "import sys,json; d=json.load(sys.stdin); print(d.get('orderId','') or d.get('id',''))" 2>/dev/null)
[ -n "$RZP_ID" ] \
  && pass "Razorpay order created (id: $RZP_ID)" \
  || warn "Razorpay order — response: $RZP_RESP"

# ══════════════════════════════════════════════════════════════════════════════
section "13. Unauthenticated Protection"
# ══════════════════════════════════════════════════════════════════════════════
for ep in "/api/my/profile" "/api/my/audits" "/api/my/orders" "/api/admin/dashboard"; do
  code=$(http_code "$BASE$ep")
  { [ "$code" = "401" ] || [ "$code" = "403" ]; } \
    && pass "$ep blocks unauthenticated ($code)" \
    || fail "$ep should block unauthenticated — got $code"
done

# ══════════════════════════════════════════════════════════════════════════════
section "14. SSR — Title Tags"
# ══════════════════════════════════════════════════════════════════════════════
for path in "/" "/pricing" "/blog" "/about"; do
  title=$(curl -s "$BASE$path" | grep -o '<title[^>]*>[^<]*</title>' | head -1)
  if [ -n "$title" ]; then
    pass "SSR title on $path — $title"
  else
    fail "SSR title missing on $path"
  fi
done

# ══════════════════════════════════════════════════════════════════════════════
section "15. Static Assets"
# ══════════════════════════════════════════════════════════════════════════════
check_page "favicon.ico"    "$BASE/favicon.ico"
check_page "manifest.json"  "$BASE/manifest.json"
check_page "og-image.png"   "$BASE/og-image.png"

# ══════════════════════════════════════════════════════════════════════════════
# Summary
# ══════════════════════════════════════════════════════════════════════════════
TOTAL=$((PASS + FAIL + WARN))
echo ""
echo "════════════════════════════════════════════════════════════"
echo -e "  ${BOLD}Results: $TOTAL checks${NC}"
echo -e "  ${GREEN}✔ Passed: $PASS${NC}"
echo -e "  ${RED}✘ Failed: $FAIL${NC}"
echo -e "  ${YELLOW}⚠ Warnings: $WARN${NC}"
echo "════════════════════════════════════════════════════════════"
if [ "$FAIL" -eq 0 ]; then
  echo -e "  ${GREEN}${BOLD}All critical checks passed ✔${NC}"
else
  echo -e "  ${RED}${BOLD}$FAIL check(s) failed — review above${NC}"
fi
echo ""
