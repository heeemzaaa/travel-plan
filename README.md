# travel-plan

## How to run

1. Create your secret file:
   ```bash
   cp .env.example .env
   ```
2. Open `.env` and change the passwords.
3. Make the HTTPS certificate (first time only, see [HTTPS](#https-self-signed-certificate)):
   ```bash
   ./scripts/generate-ssl-cert.sh
   ```
4. Start everything:
   ```bash
   docker compose up -d
   ```
5. Check that Nginx works (`-k` = accept our self-signed certificate):
   ```bash
   curl -k https://localhost
   ```
   Open https://localhost in the browser.

## HTTPS (self-signed certificate)

The app (frontend + `/api/`) is served with HTTPS by the public Nginx on port **443**.
Port **80** only redirects to HTTPS (`301`).
HTTPS stops at Nginx: inside the private `backend` network, Nginx talks to the frontend and the gateway with plain HTTP.
Grafana, Jenkins and SonarQube are not changed (HTTP).

We make the certificate ourselves (self-signed), with `openssl`. It is valid for `localhost` and `127.0.0.1`, for 1 year. The VM is opened with `https://localhost:8443` (port forwarding), so the same names work there.

### Exact steps (local)

1. Make the certificate and the key:
   ```bash
   ./scripts/generate-ssl-cert.sh
   ```
   It creates:

   | File | What it is |
   |---|---|
   | `nginx/certs/travel-plan.crt` | the certificate (public) |
   | `nginx/certs/travel-plan.key` | the private key (secret, mode `600`) |

   The folder `nginx/certs/` is in `.gitignore`: never push the key.
   If the files already exist, the script does nothing.

   The script runs this command:
   ```bash
   openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
     -keyout nginx/certs/travel-plan.key -out nginx/certs/travel-plan.crt \
     -subj "/CN=travel-plan" \
     -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
   ```
2. Check the certificate:
   ```bash
   openssl x509 -in nginx/certs/travel-plan.crt -noout -subject -enddate -ext subjectAltName
   ```
3. Start (or restart) Nginx:
   ```bash
   docker compose up -d nginx
   ```
   `docker-compose.yml` opens ports `80` and `443` and mounts `nginx/certs/` in the container (read only).
   The config is in `nginx/conf.d/default.conf` (`listen 443 ssl`, TLS 1.2 and 1.3 only).
4. Test:
   ```bash
   curl -I http://localhost          # 301, Location: https://localhost/
   curl -k https://localhost         # the frontend page
   curl --cacert nginx/certs/travel-plan.crt https://localhost   # same, and checks the certificate
   ```
5. Open https://localhost in the browser. The first time it says **"Your connection is not private"**:
   this is normal for a self-signed certificate. Click **Advanced** → **Proceed to localhost**.

### On the VM (Ansible)

Nothing to do by hand: `deploy.yml` installs `openssl` and runs `scripts/generate-ssl-cert.sh` on the VM
(first time only). Then open https://localhost:8443 and accept the warning like above.

### Make a new certificate

For example after 1 year, or to add a new IP:

```bash
rm -r nginx/certs
./scripts/generate-ssl-cert.sh
docker compose restart nginx
```

On the VM: `sudo rm -r /opt/travel-plan/nginx/certs`, then run the playbook again.

## Networks

- `frontend`: public network. Only Nginx is here and it uses port 443 (HTTPS) and 80 (redirects to HTTPS).
- `backend`: private network (`internal: true`). PostgreSQL, Neo4j and Vault are here.
  They have no `ports:`, so you cannot reach them from your computer.

## Git rules

- Never push to `main` directly.
- Create a branch `feature/<name>`, then open a Pull Request.
- A Pull Request needs 1 review before merge.

## CI tools (Jenkins + SonarQube)

They are in a separate file, so restarting the app does not restart them.

```bash
docker compose -f docker-compose.ci.yml up -d --build
```

- Jenkins: http://localhost:8080
- SonarQube: http://localhost:9000 (first login: `admin` / `admin`)
- Jenkins can reach SonarQube at `http://sonarqube:9000`.

## Vault (secrets)

Vault keeps our secrets: database passwords, JWT secret, Stripe and PayPal keys.
Vault starts **sealed** (locked). It must be **unsealed** before we can use it.

Run these from the project folder (Vault must be running: `docker compose up -d`):

| Script | When |
|---|---|
| `./scripts/vault-init.sh` | Only **one time**. Saves the unseal key + root token in `vault/init-keys.txt` (never pushed) |
| `./scripts/vault-unseal.sh` | Every time the Vault container restarts |
| `./scripts/vault-store-secrets.sh` | After you change `.env`. Copies the secrets from `.env` into Vault |

Where the secrets are:

- `secret/database`: PostgreSQL and Neo4j users and passwords
- `secret/jwt`: JWT secret
- `secret/payment`: Stripe and PayPal sandbox keys

Read a secret (example):

```bash
docker exec -e VAULT_TOKEN=<root token> vault vault kv get secret/database
```
## Pipeline (Jenkinsfile)

Jenkins checks GitHub every minute. For every Pull Request it runs:

1. **Unit Tests**: `mvn verify` in each `backend/<service>`.
   `verify` runs the tests **and** creates the JaCoCo coverage report (`target/site/jacoco/jacoco.xml`).
2. **Frontend Tests**: `npm ci` then `ng test` with coverage (`frontend/coverage/frontend/lcov.info`).
3. **SonarQube Scan**: scans each backend service and the frontend (with their coverage reports),
   then waits for the Quality Gate. If a Quality Gate fails, the pipeline fails.
4. **Docker Build**: builds an image for each service and for the frontend.
5. **Deploy** (only on `main`, after a Pull Request is merged): runs `ansible/deploy.yml` against the VM,
   the same playbook we run by hand. It uses `ansible/inventory-jenkins.ini` (Jenkins reaches the VM
   at `host.docker.internal`) and skips the `ci` tag, so Jenkins does not restart itself during its own build.
   It needs 4 Jenkins credentials:

   | ID | Kind | What |
   |---|---|---|
   | `vm-ssh-key` | SSH Username with private key | user `hamza`, a key that is in `~/.ssh/authorized_keys` on the VM |
   | `vm-become-password` | Secret text | `hamza`'s sudo password on the VM |
   | `ansible-vault-password` | Secret file | a file with the vault password |
   | `ansible-secrets` | Secret file | the **encrypted** `ansible/secrets.yml` (it is not in Git) |

If a service folder has no `pom.xml` or `Dockerfile` yet, the pipeline skips it.
The Jenkins image has Java 17, Maven, Node.js 20 and the `docker` command (`jenkins/Dockerfile`).

Jenkins uses a GitHub token (ID `github-token`, scopes `repo:status` + `public_repo`):
- Without a token, GitHub allows only 60 requests per hour, which is too few for a scan every minute.
- With a token, Jenkins can show ✅ or ❌ on each Pull Request.

## Logs (Loki + Alloy + Grafana)

```
containers --logs--> Alloy (collects) --> Loki (stores) --> Grafana (shows)
```

- **Alloy** (`alloy/config.alloy`) finds every Docker container and reads its logs.
  Each log line gets a label `container` (example: `container="nginx"`).
- **Loki** stores the logs. It is only on the private `backend` network.
- **Grafana** shows the logs: http://localhost:3000 (login from `.env`: `GRAFANA_ADMIN_USER` / `GRAFANA_ADMIN_PASSWORD`).
  Loki is added automatically (`grafana/provisioning/datasources/loki.yml`).

How to search in Grafana: **Explore** → choose **Loki** → write a query:

| Query | Meaning |
|---|---|
| `{container="nginx"}` | All logs of Nginx |
| `{container=~".+"} \|= "abc-123"` | Lines that contain `abc-123` in **all** containers (use it to follow one trace ID) |

## Load balancing (2 replicas per service)

```
browser --> Nginx :443 /api/ --> api-gateway (2 replicas)
                                     |
             gateway calls http://nginx:8081 / 8082 / 8083
                                     v
            Nginx (internal) --> user-service / travel-service / payment-service (2 replicas each)
```

- Each service has `deploy: replicas: 2` in `docker-compose.yml`.
- Nginx sends requests to replica 1, then 2, then 1... (`nginx/conf.d/upstreams.conf`).
- If a replica is down, Nginx tries the other one (`nginx/conf.d/00-proxy.conf`).
- Nginx asks Docker's DNS again every 5 seconds (`resolve`), so a restarted replica is used again automatically.
- Ports 8081-8083 are **internal only** (not in `ports:`).

**For Person B:** the gateway must call the services with these URLs:

| Service | URL from the gateway |
|---|---|
| user-service | `http://nginx:8081` |
| travel-service | `http://nginx:8082` |
| payment-service | `http://nginx:8083` |

Each service is built from `backend/<service>/Dockerfile`. The first `docker compose up -d --build` takes a few minutes (Maven downloads).
User and payment services wait for Postgres, travel-service waits for Neo4j (healthchecks).
All containers have `restart: unless-stopped`: they start again after a crash or a server reboot.
The whole stack needs about **3 GB of RAM**.

### Trace ID

Nginx creates an `X-Trace-Id` for each request on port 443, sends it to the gateway, and returns it to the browser.
The gateway must send the **same** `X-Trace-Id` header when it calls a service, and every service must write it in its logs.
Then in Grafana: `{container=~".+"} |= "<trace id>"` shows the whole path of one request.

### Failover test

Run the load test script while you stop a replica:
see [docs/load-test.md](docs/load-test.md) for the full demo.

```bash
ADMIN_EMAIL=admin@travelplan.local ADMIN_PASSWORD='your_admin_password' \
  ./scripts/load-test.sh https://localhost/api/travels 2000 20
# in another terminal, while it runs:
docker stop travel-plan-travel-service-1
```

The result must show `Errors: 0`.

## Deploy with Ansible

Ansible runs on the laptop and deploys everything to the VM through SSH on `localhost:2222`
(the VM has only a NAT adapter, VirtualBox forwards the ports).
To create the VM, see [docs/vm-setup.md](docs/vm-setup.md).

Files in `ansible/`:

| File | What it does |
|---|---|
| `ansible.cfg` | Ansible settings (uses `inventory.ini`) |
| `inventory.ini` | The machine to deploy to: the VM, user `hamza` |
| `secrets.example.yml` | Example of the secrets. Copy it to `secrets.yml` (never pushed) |
| `requirements.yml` | Extra modules: `community.docker` 4.8.10 (newer than the one inside Ansible 9.2) |
| `deploy.yml` | The playbook |
| `templates/env.j2` | Template of the `.env` file, filled with values read from Vault |

First time only, install the extra modules and prepare the secrets:

```bash
cd ansible
ansible-galaxy collection install -r requirements.yml
cp secrets.example.yml secrets.yml
nano secrets.yml                 # change the passwords
ansible-vault encrypt secrets.yml   # choose a vault password (remember it!)
```

Deploy (asks the VM `hamza` password, then the ansible-vault password):

```bash
cd ansible
ansible-playbook deploy.yml --ask-become-pass --ask-vault-pass
```

What `deploy.yml` does:

1. Installs Docker, Docker Compose, Git and OpenSSL
2. Sets `vm.max_map_count` (needed by SonarQube)
3. Downloads the project from GitHub into `/opt/travel-plan`, then makes the self-signed HTTPS certificate (first time only)
4. Starts Vault
5. Initializes Vault (first time only) and saves the keys in `/opt/travel-plan/vault/init-keys.txt` (root only)
6. Unseals Vault (only when it is sealed, for example after a reboot)
7. Turns on the `secret/` storage (first time only)
8. Saves the secrets from `secrets.yml` into Vault (only if they are not there yet: `-cas=0`)
9. Reads the secrets **from Vault** and writes `/opt/travel-plan/.env` (root only)
10. Starts the app stack (rebuilds the images only when the code changed)
11. Starts Jenkins and SonarQube

**Idempotent:** run it a second time and the summary shows `changed=0`.

After the deploy:

- App: https://localhost:8443 (accept the self-signed certificate warning)
- Grafana: http://localhost:3000
- Jenkins: http://localhost:8080
- SonarQube: http://localhost:9000

These are the VirtualBox port forwarding rules (see [docs/vm-setup.md](docs/vm-setup.md)).
Port 80 is not forwarded: always use `https://localhost:8443`.

## Least privilege (databases)

### PostgreSQL: one user per service

| DB user | Used by | Can do | Cannot do |
|---|---|---|---|
| `user_service` | user-service | owns and uses the `users` table | read or change `payment_methods` |
| `payment_service` | payment-service | owns and uses `payment_methods`; only `REFERENCES` on `users` (for the foreign key) | read or change `users` |
| `travel_admin` | Postgres itself only | admin | - (no service uses it) |

- The users are created by `postgres/init/01-create-service-users.sh` the first time Postgres starts (empty volume).
- `payment_methods.user_id -> users.id` has `ON DELETE CASCADE`. When user-service deletes a user,
  Postgres deletes the user's payment methods itself. user-service needs no right on `payment_methods` for that.
- payment-service starts only when user-service is healthy (the `users` table exists), so it can create the foreign key.
- The passwords (`USER_SERVICE_DB_PASSWORD`, `PAYMENT_SERVICE_DB_PASSWORD`) are in Vault (`secret/database`).

Check it yourself:

```bash
docker exec postgres psql -U user_service -d travel_plan -c "select count(*) from payment_methods"
# ERROR:  permission denied for table payment_methods
docker exec postgres psql -U payment_service -d travel_plan -c "select count(*) from users"
# ERROR:  permission denied for table users
```

**Existing database:** the script runs only when the volume is empty.
If your Postgres already has data, recreate it (this deletes the data): `docker compose down -v` then `docker compose up -d`.
With Ansible, deploy on a **fresh VM** (the old `secret/database` in Vault does not have the new passwords).

### Neo4j

Neo4j Community Edition has no user roles (that is an Enterprise feature).
So: only travel-service knows the Neo4j password (from Vault), and Neo4j is only on the private `backend` network.

## Image versions and updates

All infrastructure images use an **exact version**, so a deploy always installs the same thing.
To patch: check the newest version on Docker Hub, change the tag, test, and open a Pull Request.

| Image | Version | Note |
|---|---|---|
| `postgres` | 16.16 | Major 16 (supported until 2028). A new major needs a data migration |
| `neo4j` | 5.26.35 | 5.26 is the LTS (long-term support) version |
| `hashicorp/vault` | 1.21.4 | |
| `nginx` | 1.30.8 | Even numbers (1.30) are the stable line |
| `grafana/loki` | 3.7.11 | |
| `grafana/alloy` | v1.22.0 | Replaces Promtail (end of life since March 2026) |
| `grafana/grafana` | 13.4.0 | |
| `jenkins/jenkins` | 2.580.3-lts-jdk21 | The `lts-jdk17` images stopped at 2.541.3. Services still target Java 17 (`release 17`) |
| `sonarqube` | 26.12.0.136340-community | |
| `docker` (cli in Jenkins) | 29.10.1-cli | |

Ansible: `community.docker` 4.8.10 (`ansible/requirements.yml`).

