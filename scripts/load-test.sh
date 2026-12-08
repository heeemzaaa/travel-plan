#!/bin/bash
# Load test: send many requests in parallel and count the answers.
# Use it to show that the load balancer handles a stopped replica with no errors.
#
# Usage:
#   ./scripts/load-test.sh [URL] [REQUESTS] [WORKERS]
# Example (VM):
#   ADMIN_EMAIL=admin@travelplan.local ADMIN_PASSWORD=xxx ./scripts/load-test.sh http://192.168.56.10/api/travels 2000 20

# Settings (with default values)
URL=${1:-http://localhost/api/travels}
REQUESTS=${2:-1000}
WORKERS=${3:-10}

echo "URL:      $URL"
echo "Requests: $REQUESTS (sent by $WORKERS workers in parallel)"
