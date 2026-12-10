#!/bin/bash
# Load test: send many requests in parallel and count the answers.
# Use it to show that the load balancer handles a stopped replica with no errors.
#
# Usage:
#   ./scripts/load-test.sh [URL] [REQUESTS] [WORKERS]
# Example (VM):
#   ADMIN_EMAIL=admin@travelplan.local ADMIN_PASSWORD=xxx ./scripts/load-test.sh https://localhost:8443/api/travels 2000 20

# Settings (with default values)
URL=${1:-https://localhost/api/travels}
REQUESTS=${2:-1000}
WORKERS=${3:-10}

echo "URL:      $URL"
echo "Requests: $REQUESTS (sent by $WORKERS workers in parallel)"

# Log in as admin to get a JWT token (the API needs it).
# The password is given as a variable, so it is never written in this file.
TOKEN=""
if [ -n "$ADMIN_EMAIL" ] && [ -n "$ADMIN_PASSWORD" ]; then
    # The login URL is on the same server: https://HOST/api/auth/login
    # -k = accept our self-signed certificate
    BASE_URL=$(echo "$URL" | cut -d/ -f1-3)
    TOKEN=$(curl -sk -X POST "$BASE_URL/api/auth/login" \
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

# Each answer code (200, 401, 502...) is written on one line of this file
RESULTS=$(mktemp)

# One worker = sends its share of the requests, one after the other.
# "000" means no answer at all (connection error or timeout of 5 seconds).
worker() {
    local count=$((REQUESTS / WORKERS))
    for i in $(seq 1 "$count"); do
        curl -sk -o /dev/null -m 5 -w "%{http_code}\n" \
            -H "Authorization: Bearer $TOKEN" "$URL" >> "$RESULTS"
    done
}

# Start all workers at the same time ("&" = in the background), then wait for all
START=$(date +%s)
for w in $(seq 1 "$WORKERS"); do
    worker &
done
wait
END=$(date +%s)

# Summary: how many of each answer code, and how many errors
TOTAL=$(wc -l < "$RESULTS")
OK=$(grep -c "^200$" "$RESULTS")
ERRORS=$((TOTAL - OK))
SECONDS_USED=$((END - START))

echo ""
echo "----- Result -----"
echo "Answer codes (count code):"
sort "$RESULTS" | uniq -c
echo "Total: $TOTAL requests in $SECONDS_USED seconds"
echo "OK (200): $OK"
echo "Errors:   $ERRORS"

rm "$RESULTS"

# Exit code 1 if there was at least one error (useful in scripts)
if [ "$ERRORS" -gt 0 ]; then
    exit 1
fi
