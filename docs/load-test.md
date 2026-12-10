# Load test and failover demo

Goal: show that the load balancer (Nginx) keeps answering **with no errors**
while we stop one replica of a service.

Every service has 2 replicas. Nginx sends requests to replica 1, then 2, then 1...
If a replica is stopped, Nginx sends the request to the other one (`nginx/conf.d/00-proxy.conf`).

## The demo (2 terminals on the laptop)

**Terminal 1**: start the load test (2000 requests, 20 in parallel):

```bash
ADMIN_EMAIL=admin@travelplan.local ADMIN_PASSWORD='your_admin_password' \
  ./scripts/load-test.sh https://localhost:8443/api/travels 2000 20
```

**Terminal 2**: while terminal 1 is running, stop one replica of travel-service and one of the gateway:

```bash
ssh -p 2222 hamza@localhost
sudo docker ps --format '{{.Names}}' | grep -E 'gateway|travel'   # see the replicas
sudo docker stop travel-plan-travel-service-1
sudo docker stop travel-plan-api-gateway-1
```

**Expected result in terminal 1:**

```
----- Result -----
Answer codes (count code):
   2000 200
Total: 2000 requests in ... seconds
OK (200): 2000
Errors:   0
```

Then start the replicas again (Nginx uses them again after a few seconds, no restart needed):

```bash
sudo docker start travel-plan-travel-service-1 travel-plan-api-gateway-1
```

## Why there are 0 errors

1. `docker stop` sends a stop signal to the replica. Spring Boot starts a **graceful shutdown**:
   it finishes the requests it is already working on, and refuses new connections.
2. Nginx gets "connection refused" from that replica, so it sends the request to the **other replica**
   (`proxy_next_upstream error timeout ...` in `nginx/conf.d/00-proxy.conf`). The user never sees an error.
3. Nginx does not use the stopped replica for 10 seconds (`max_fails=1 fail_timeout=10s`).
4. When the replica starts again, Nginx finds it with Docker's DNS (`resolve`, every 5 seconds).

Tested: 3000 requests with 20 workers, one travel-service replica and one gateway replica stopped
during the test: **3000 OK, 0 errors**. After `docker start`, the requests are split 50/50 again.

## Show it in the logs

Each Nginx log line shows which replica answered (`upstream=IP:port`).
In Grafana (http://localhost:3000) → **Explore** → **Loki**:

```
{container="nginx"} |= "/api/travels"
```

Before the stop you see 2 different IPs for travel-service. After the stop you see only 1.

## Answer codes

| Code | Meaning |
|---|---|
| `200` | OK |
| `401` | No token or wrong token (check `ADMIN_EMAIL` / `ADMIN_PASSWORD`) |
| `502` / `504` | Nginx could not reach any replica |
| `000` | No answer at all (connection error or more than 5 seconds) |
