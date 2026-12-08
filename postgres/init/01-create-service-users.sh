#!/bin/bash
# Least privilege: one Postgres user per service.
# Postgres runs this file ONE time, when the database is created (empty volume).
#
#   user_service    -> owns the "users" table
#   payment_service -> owns the "payment_methods" table
#                      + can only LINK to users.id (REFERENCES), not read or change users
set -e

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<EOSQL
-- 1. Create the two users
CREATE ROLE user_service LOGIN PASSWORD '$USER_SERVICE_DB_PASSWORD';
CREATE ROLE payment_service LOGIN PASSWORD '$PAYMENT_SERVICE_DB_PASSWORD';

-- 2. Only our users can connect to this database
REVOKE ALL ON DATABASE $POSTGRES_DB FROM PUBLIC;
GRANT CONNECT ON DATABASE $POSTGRES_DB TO user_service, payment_service;

-- 3. Each service can create its own table in the "public" schema
--    (the owner of a table is the only one who can use it, unless we GRANT more)
GRANT USAGE, CREATE ON SCHEMA public TO user_service, payment_service;

-- 4. When user_service creates a table (users), payment_service gets only REFERENCES:
--    it can make the foreign key payment_methods.user_id -> users.id (ON DELETE CASCADE),
--    but it can NOT read, insert, update or delete users.
ALTER DEFAULT PRIVILEGES FOR ROLE user_service IN SCHEMA public
    GRANT REFERENCES ON TABLES TO payment_service;
EOSQL

echo "Created user_service and payment_service with least privilege."
