#!/bin/bash
# Initialize Vault. Run this ONLY ONE TIME.
# It saves the unseal key and the root token in vault/init-keys.txt
# Run from the project folder: ./scripts/vault-init.sh

KEYS_FILE="vault/init-keys.txt"

# Stop if the keys file already exists (we don't want to lose the old keys)
if [ -f "$KEYS_FILE" ]; then
    echo "Vault is already initialized: $KEYS_FILE exists. Nothing to do."
    exit 1
fi

# 1 key is enough for our project (key-shares=1, key-threshold=1)
# If it fails (for example Vault is not running), delete the empty file.
if ! docker exec vault vault operator init -key-shares=1 -key-threshold=1 > "$KEYS_FILE"; then
    rm "$KEYS_FILE"
    echo "Init failed. Is Vault running? Try: docker compose up -d"
    exit 1
fi

echo "Done. Your keys are saved in $KEYS_FILE"
echo "Keep this file safe and never push it."
