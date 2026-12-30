#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/../backend"

echo "Running OmniQA 2.0 Guardrail Drill Suite (5 Drills)..."
pytest test_guardrail_drills.py -v
