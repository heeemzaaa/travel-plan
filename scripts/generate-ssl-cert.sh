#!/bin/bash
# Make a self-signed SSL certificate for HTTPS (public Nginx, port 443).
#
# Usage (from the project folder):
#   ./scripts/generate-ssl-cert.sh
#
# It writes 2 files (never pushed, see .gitignore):
#   nginx/certs/travel-plan.crt   the certificate (public)
#   nginx/certs/travel-plan.key   the private key (secret)
#
# If the files already exist, it does nothing. To make new ones, delete
# nginx/certs/ first.
#
# Self-signed = we sign it ourselves (no certificate authority).
# The browser shows a warning the first time: this is normal.
set -e

# The folder of this script, so it works from anywhere
PROJECT_DIR=$(cd "$(dirname "$0")/.." && pwd)
CERT_DIR="$PROJECT_DIR/nginx/certs"
CERT="$CERT_DIR/travel-plan.crt"
KEY="$CERT_DIR/travel-plan.key"

if [ -f "$CERT" ] && [ -f "$KEY" ]; then
    echo "Certificate already exists: $CERT"
    exit 0
fi

mkdir -p "$CERT_DIR"

# -x509          = make a certificate, not a request
# -nodes         = no password on the key (Nginx must read it alone at start)
# -days 365      = valid for 1 year
# subjectAltName = the names and IPs the certificate is valid for:
#                  localhost and 127.0.0.1 (the VM is opened with
#                  https://localhost:8443, thanks to port forwarding)
openssl req -x509 -nodes -days 365 \
    -newkey rsa:2048 \
    -keyout "$KEY" \
    -out "$CERT" \
    -subj "/CN=travel-plan" \
    -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"

# Only the owner can read the private key
chmod 600 "$KEY"
chmod 644 "$CERT"

echo "Certificate created:"
echo "  $CERT"
echo "  $KEY"
