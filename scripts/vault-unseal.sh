#!/bin/bash
# Unseal (unlock) Vault. Run this every time the Vault container restarts.
# Run from the project folder: ./scripts/vault-unseal.sh

KEYS_FILE="vault/init-keys.txt"

if [ ! -f "$KEYS_FILE" ]; then
    echo "$KEYS_FILE not found. Run ./scripts/vault-init.sh first."
    exit 1
fi

# The line looks like: "Unseal Key 1: abc123..."  -> we take the 4th word
UNSEAL_KEY=$(grep "Unseal Key 1:" "$KEYS_FILE" | awk '{print $4}')

docker exec vault vault operator unseal "$UNSEAL_KEY"
