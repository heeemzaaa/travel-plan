#!/bin/bash
# Save our secrets (from the .env file) inside Vault.
# You can run it many times: it just writes the same values again.
# Run from the project folder: ./scripts/vault-store-secrets.sh

KEYS_FILE="vault/init-keys.txt"

if [ ! -f "$KEYS_FILE" ] || [ ! -f ".env" ]; then
    echo "Need $KEYS_FILE and .env. Run ./scripts/vault-init.sh and: cp .env.example .env"
    exit 1
fi

# Load the values from .env (POSTGRES_PASSWORD, JWT_SECRET, ...)
source .env

# The line looks like: "Initial Root Token: hvs.abc123..."  -> we take the 4th word
ROOT_TOKEN=$(grep "Initial Root Token:" "$KEYS_FILE" | awk '{print $4}')

# Turn on the "secret/" storage (KV version 2), only if it is not on yet
if docker exec -e VAULT_TOKEN="$ROOT_TOKEN" vault vault secrets list | grep -q "^secret/"; then
    echo "secret/ storage is already on"
else
    docker exec -e VAULT_TOKEN="$ROOT_TOKEN" vault vault secrets enable -path=secret kv-v2
fi

# Database credentials -> secret/database
docker exec -e VAULT_TOKEN="$ROOT_TOKEN" vault vault kv put secret/database \
    postgres_user="$POSTGRES_USER" \
    postgres_password="$POSTGRES_PASSWORD" \
    postgres_db="$POSTGRES_DB" \
    user_service_db_password="$USER_SERVICE_DB_PASSWORD" \
    payment_service_db_password="$PAYMENT_SERVICE_DB_PASSWORD" \
    neo4j_user="$NEO4J_USER" \
    neo4j_password="$NEO4J_PASSWORD"

# JWT secret -> secret/jwt
docker exec -e VAULT_TOKEN="$ROOT_TOKEN" vault vault kv put secret/jwt \
    secret="$JWT_SECRET"

# Stripe and PayPal sandbox keys -> secret/payment
docker exec -e VAULT_TOKEN="$ROOT_TOKEN" vault vault kv put secret/payment \
    stripe_secret_key="$STRIPE_SECRET_KEY" \
    stripe_publishable_key="$STRIPE_PUBLISHABLE_KEY" \
    paypal_client_id="$PAYPAL_CLIENT_ID" \
    paypal_client_secret="$PAYPAL_CLIENT_SECRET"

# Grafana admin login -> secret/grafana
docker exec -e VAULT_TOKEN="$ROOT_TOKEN" vault vault kv put secret/grafana \
    admin_user="$GRAFANA_ADMIN_USER" \
    admin_password="$GRAFANA_ADMIN_PASSWORD"

# First admin account of the dashboard -> secret/admin
docker exec -e VAULT_TOKEN="$ROOT_TOKEN" vault vault kv put secret/admin \
    email="$APP_ADMIN_EMAIL" \
    password="$APP_ADMIN_PASSWORD"

echo "All secrets are saved in Vault."
