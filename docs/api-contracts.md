# Travel-Plan API Contracts (Phase 1)

All external requests enter through Nginx -> **API Gateway** under `/api/**`.
Every request and response carries an `X-Trace-Id` header for distributed log correlation across the Gateway and all microservices.

## Standard Error Format (`400`, `401`, `403`, `404`, `500`)

```json
{
  "timestamp": "2026-12-07T12:00:00Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "path": "/api/users",
  "traceId": "c7b8a1d2-4e5f-4a6b-8c9d-0e1f2a3b4c5d",
  "fieldErrors": {
    "email": "must be a valid email address"
  }
}
```

## 1. Auth & User Service (`/api/auth`, `/api/users`)

### `POST /api/auth/login` (Public)
Request:
```json
{
  "email": "admin@travelplan.local",
  "password": "StrongPassword123!"
}
```
Response (`200 OK`):
```json
{
  "token": "<jwt>",
  "tokenType": "Bearer",
  "expiresIn": 86400,
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "admin@travelplan.local",
    "fullName": "System Admin",
    "role": "ROLE_ADMIN"
  }
}
```

### `GET /api/auth/me` (Authenticated)
Response (`200 OK`): returns current user summary.

### `GET /api/users` (`ROLE_ADMIN`)
Response (`200 OK`): array of user objects (password hash never returned).

### `GET /api/users/{id}` (`ROLE_ADMIN`)
Response (`200 OK`): user object or `404 Not Found`.

### `POST /api/users` (`ROLE_ADMIN`)
Request:
```json
{
  "email": "traveler@travelplan.local",
  "password": "Password123!",
  "fullName": "Jane Doe",
  "role": "ROLE_USER",
  "active": true
}
```
Response (`201 Created`): created user object.

### `PUT /api/users/{id}` (`ROLE_ADMIN`)
Request: same shape as `POST /api/users` (password optional on update).
Response (`200 OK`): updated user object.

### `DELETE /api/users/{id}` (`ROLE_ADMIN`)
Response (`204 No Content`): deletes user and cascades to `payment_methods` via `ON DELETE CASCADE`.

---

## 2. Travel Service (`/api/travels`) (`ROLE_ADMIN`)

Each travel entry includes all 6 required domain fields: **destinations**, **dates**, **duration**, **activities**, **accommodation**, and **transportation**.

### `GET /api/travels`
Response (`200 OK`): array of travel objects.

### `GET /api/travels/{id}`
Response (`200 OK`): travel object or `404 Not Found`.

### `POST /api/travels`
Request:
```json
{
  "title": "Morocco Cultural Tour",
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "startDate": "2026-06-01",
  "endDate": "2026-06-08",
  "durationDays": 7,
  "destinations": [
    { "city": "Marrakech", "country": "Morocco", "description": "Red City" },
    { "city": "Fes", "country": "Morocco", "description": "Medina & Culture" }
  ],
  "activities": [
    { "name": "Medina Guided Walk", "category": "SIGHTSEEING", "scheduledDate": "2026-06-02", "cost": 45.0 }
  ],
  "accommodation": {
    "name": "Riad Atlas",
    "type": "RIAD",
    "address": "Derb Sidi Bouloukat, Marrakech",
    "checkIn": "2026-06-01",
    "checkOut": "2026-06-08"
  },
  "transportation": {
    "mode": "FLIGHT",
    "carrier": "Royal Air Maroc",
    "departureLocation": "CMN",
    "arrivalLocation": "RAK",
    "departureTime": "2026-06-01T09:00:00Z",
    "arrivalTime": "2026-06-01T10:15:00Z"
  }
}
```
Response (`201 Created`): created travel object with generated `id`.

### `PUT /api/travels/{id}`
Response (`200 OK`): updated travel object.

### `DELETE /api/travels/{id}`
Response (`204 No Content`): executes Neo4j `DETACH DELETE` cascade on the `Travel` node and its owned child nodes.

---

## 3. Payment Service (`/api/payments`) (`ROLE_ADMIN`)

Supports **STRIPE** and **PAYPAL** sandbox payment methods linked to `users(id)`.

### `GET /api/payments` (optional `?userId=<uuid>`)
Response (`200 OK`): array of payment methods.

### `GET /api/payments/{id}`
Response (`200 OK`): payment method or `404 Not Found`.

### `POST /api/payments`
Request:
```json
{
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "provider": "STRIPE",
  "accountIdentifier": "pm_card_visa",
  "label": "Corporate Visa •••• 4242",
  "isDefault": true,
  "status": "ACTIVE"
}
```
Response (`201 Created`): created payment method (validated against Stripe/PayPal sandbox rules).

### `PUT /api/payments/{id}`
Response (`200 OK`): updated payment method.

### `DELETE /api/payments/{id}`
Response (`204 No Content`).

### `POST /api/payments/validate`
Request: `{ "provider": "STRIPE" | "PAYPAL", "accountIdentifier": "..." }`
Response (`200 OK`): `{ "valid": true, "provider": "STRIPE", "mode": "SANDBOX", "message": "..." }`
