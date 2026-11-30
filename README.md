# travel-plan

## How to run

1. Create your secret file:
   ```bash
   cp .env.example .env
   ```
2. Open `.env` and change the passwords.
3. Start everything:
   ```bash
   docker compose up -d
   ```
4. Check that Nginx works:
   ```bash
   curl http://localhost
   ```

## Networks

- `frontend`: public network. Only Nginx is here and it uses port 80.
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
