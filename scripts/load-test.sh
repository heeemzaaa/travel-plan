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

# Log in as admin to get a JWT token (the API needs it).
# The password is given as a variable, so it is never written in this file.
TOKEN=""
if [ -n "$ADMIN_EMAIL" ] && [ -n "$ADMIN_PASSWORD" ]; then
    # The login URL is on the same server: http://HOST/api/auth/login
    BASE_URL=$(echo "$URL" | cut -d/ -f1-3)
    TOKEN=$(curl -s -X POST "$BASE_URL/api/auth/login" \
        -H "Content-Type: application/json" \
        -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}" \
        | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
    if [ -z "$TOKEN" ]; then
        echo "Login failed. Check ADMIN_EMAIL and ADMIN_PASSWORD."
        exit 1
    fi
    echo "Logged in as $ADMIN_EMAIL"
else
    echo "No ADMIN_EMAIL / ADMIN_PASSWORD: sending requests without a token"
fi
