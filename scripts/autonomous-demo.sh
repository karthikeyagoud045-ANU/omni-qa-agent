#!/usr/bin/env bash
set -euo pipefail

API_URL="${API_URL:-http://localhost:8000}"
TARGET_URL="${1:-https://www.saucedemo.com}"
BUG_DESC="${2:-Check login and checkout flow for errors}"

echo "Starting autonomous QA mission against $TARGET_URL..."
RESP=$(curl -s -X POST "$API_URL/api/mission" \
  -H "Content-Type: application/json" \
  -d "{\"url\":\"$TARGET_URL\",\"bug_description\":\"$BUG_DESC\",\"mode\":\"bug_hunter\"}")

MISSION_ID=$(echo "$RESP" | python3 -c "import sys,json; print(json.load(sys.stdin)['mission_id'])")
echo "Mission ID: $MISSION_ID"
echo "Streaming live logs..."
curl -N -s "$API_URL/api/stream/$MISSION_ID"
echo ""
echo "Final report:"
curl -s "$API_URL/api/report/$MISSION_ID"
