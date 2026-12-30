#!/usr/bin/env bash
set -euo pipefail

API_URL="${API_URL:-http://localhost:8000}"
TARGET_URL="${1:-http://localhost:3000}"

echo "Starting human-in-the-loop approval demo against $TARGET_URL (requires DEV_MODE=true)..."
RESP=$(curl -s -X POST "$API_URL/api/mission" \
  -H "Content-Type: application/json" \
  -d "{\"url\":\"$TARGET_URL\",\"bug_description\":\"Click Transfer Funds button\",\"mode\":\"bug_hunter\"}")

MISSION_ID=$(echo "$RESP" | python3 -c "import sys,json; print(json.load(sys.stdin)['mission_id'])")
echo "Mission ID: $MISSION_ID"
echo "Polling pending approvals..."
sleep 4
curl -s "$API_URL/api/approvals/$MISSION_ID"
echo ""
echo "To approve: curl -X POST $API_URL/api/approval -H 'Content-Type: application/json' -d '{\"approval_id\":\"<ID>\",\"decision\":\"approve\"}'"
