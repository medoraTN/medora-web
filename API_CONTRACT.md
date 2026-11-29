# Medora API Contract

## Base URL and Request Conventions

- **Local API base URL:** `http://localhost:3000`
- **API prefix:** `/api`
- **Frontend local origin allowed by default:** `http://localhost:4200`
- Send JSON bodies with `Content-Type: application/json`.
- Protected endpoints require `Authorization: Bearer <token>`.
- The API accepts JSON bodies up to **10 KB**.
- Dates in JSON responses are **ISO 8601** strings.

> **Note:** The deployed base URL is environment-specific; this repository does not define it.

---

## Roles and Authorization

### Roles

- `ADMIN`
- `MEDICAL`
- `ADMIN_STAFF`
- `SUPERVISOR`

### Endpoint Access Matrix

| Endpoint                                                                                                                                                         | Access                            |
| :--------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------- |
| `POST /api/auth/login`                                                                                                                                           | Public                            |
| `GET /api/auth/me`                                                                                                                                               | Any authenticated, active user    |
| `POST /api/patients`                                                                                                                                             | `ADMIN`, `ADMIN_STAFF`            |
| `GET /api/patients`, `GET /api/patients/:id`                                                                                                                     | All four roles                    |
| `PATCH /api/patients/:id/status`                                                                                                                                 | `ADMIN`, `MEDICAL`                |
| `GET /api/patients/:patientId/medical-record`                                                                                                                    | `ADMIN`, `MEDICAL`, `SUPERVISOR`  |
| `PATCH /api/patients/:patientId/medical-record`, `POST /api/patients/:patientId/medical-record/notes`                                                            | `ADMIN`, `MEDICAL`                |
| `POST /api/reservations`, `PATCH /api/reservations/:id`, `POST /api/reservations/:id/reschedule`, `DELETE /api/reservations/:id`                                | `ADMIN`, `ADMIN_STAFF`, `MEDICAL` |
| `GET /api/reservations`, `GET /api/reservations/reminders`, `GET /api/reservations/slots`, `GET /api/reservations/:id/history`                                  | All four roles                    |
| `POST /api/units`, `POST /api/beds`                                                                                                                              | `ADMIN`, `ADMIN_STAFF`            |
| `GET /api/units`, `GET /api/beds`, `GET /api/beds/:id/history`                                                                                                   | All four roles                    |
| `POST /api/beds/:id/assign`, `POST /api/beds/:id/transfer`, `POST /api/beds/:id/release`, `PATCH /api/beds/:id/status`                                           | `ADMIN`, `ADMIN_STAFF`, `MEDICAL` |
| `POST /api/exams`, `PATCH /api/exams/:id`, `POST /api/exams/:id/result`, `DELETE /api/exams/:id` | `ADMIN`, `ADMIN_STAFF`, `MEDICAL` |
| `GET /api/exams`, `GET /api/exams/patient/:patientId` | All four roles |
| All `/api/users` endpoints                                                                                                                                       | `ADMIN` only                      |
| `GET /api/operating-rooms`, `GET /api/interventions`, `GET /api/interventions/:id/history`                                                                       | All four roles                    |
| `POST /api/operating-rooms`, `PATCH /api/operating-rooms/:id/status`, `POST /api/interventions`, `PATCH /api/interventions/:id`, `DELETE /api/interventions/:id` | `ADMIN`, `ADMIN_STAFF`, `MEDICAL` |
| `POST /api/icu/stays`, `PATCH /api/icu/stays/:id/condition`, `PATCH /api/icu/stays/:id/notes`, `POST /api/icu/stays/:id/discharge` | `ADMIN`, `ADMIN_STAFF`, `MEDICAL` |
| `GET /api/icu/stays`, `GET /api/icu/stays/:id/history` | All four roles |
| `GET /api/pharmacy/items`, `GET /api/pharmacy/items/:id` | All four roles |
| `POST /api/pharmacy/items`, `PATCH /api/pharmacy/items/:id`, `PATCH /api/pharmacy/items/:id/deactivate` | `ADMIN`, `ADMIN_STAFF` |
| `POST /api/exams`, `PATCH /api/exams/:id`, `DELETE /api/exams/:id`, `POST /api/exams/:id/result` | `ADMIN`, `ADMIN_STAFF`, `MEDICAL` |
| `GET /api/exams`, `GET /api/exams/:id`, `GET /api/exams/patient/:patientId` | All four roles |
| `POST /api/exams/:id/comments` | `ADMIN`, `MEDICAL`, `SUPERVISOR` |

> Every protected request checks the user’s current active state and role from the backend. Deactivation or a role change therefore takes effect immediately for existing JWTs as well.

---

## Authentication

### `POST /api/auth/login`

Public endpoint.

**Request:**

```json
{
  "email": "user@example.com",
  "password": "user-password"
}
```

**Success (`200 OK`):**

```json
{
  "token": "<jwt>",
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "firstName": "Sam",
    "lastName": "Example",
    "role": "MEDICAL"
  }
}
```

- Invalid credentials, unknown accounts, and inactive accounts return `401 INVALID_CREDENTIALS` with the same response.
- Invalid input returns `400 VALIDATION_ERROR`.
- The response sets `Cache-Control: no-store`.

---

### `GET /api/auth/me`

Requires a bearer token (`Authorization: Bearer <token>`).

**Success (`200 OK`):**

```json
{
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "firstName": "Sam",
    "lastName": "Example",
    "role": "MEDICAL"
  }
}
```

- A missing/invalid token or inactive/deleted account returns `401 UNAUTHENTICATED`.

---

## Patients

### Patient Object

```json
{
  "id": "patient-id",
  "recordNumber": "D-1001",
  "firstName": "Alex",
  "lastName": "Patient",
  "dateOfBirth": "1990-05-17T00:00:00.000Z",
  "sex": "UNKNOWN",
  "phone": "+33123456789",
  "address": null,
  "arrivalReason": "Fever",
  "urgencyLevel": 2,
  "status": "WAITING",
  "internalNotes": null,
  "createdAt": "2026-01-01T10:00:00.000Z",
  "updatedAt": "2026-01-01T10:00:00.000Z"
}
```

- **`sex`:** `FEMALE`, `MALE`, `OTHER`, `UNKNOWN`.
- **`address` and `internalNotes`:** May be `null`.
- **`status`:** `WAITING`, `IN_PROGRESS`, `IN_EXAMINATION`, `WAITING_RESULT`, `READY_FOR_DISCHARGE`, `DISCHARGED`, `TRANSFERRED`, `CANCELLED`.

---

### `POST /api/patients`

Requires `ADMIN` or `ADMIN_STAFF`.

- **Required fields:** `recordNumber`, `firstName`, `lastName`, `dateOfBirth`, `phone`, `arrivalReason`, `urgencyLevel`.
- **Optional fields:** `sex`, `address`, `internalNotes`.
- `sex` defaults to `UNKNOWN`.
- `status` is assigned as `WAITING` by the backend and must not be sent.

**Request:**

```json
{
  "recordNumber": "D-1001",
  "firstName": "Alex",
  "lastName": "Patient",
  "dateOfBirth": "1990-05-17",
  "sex": "UNKNOWN",
  "phone": "+33123456789",
  "address": null,
  "arrivalReason": "Fever",
  "urgencyLevel": 2,
  "internalNotes": null
}
```

**Success (`201 Created`):**

```json
{
  "patient": { "...": "patient object" }
}
```

- `dateOfBirth` must be `YYYY-MM-DD` and cannot be in the future.
- `phone` must contain at least six digits and may use `+`, spaces, parentheses, periods, or hyphens.
- `recordNumber` and `phone` are unique; duplicates return `409 CONFLICT`.

---

### `GET /api/patients`

Requires any authenticated role.

**Query Parameters:**

- `page`: integer $\ge 1$; default `1`
- `pageSize`: integer $1$–$100$; default `20`
- `search`: optional; partial matching across `firstName`, `lastName`, `recordNumber`, and `phone`
- `status`: optional patient status

> Unknown query parameters are rejected (`400 VALIDATION_ERROR`).

**Success (`200 OK`):**

```json
{
  "items": [{ "...": "patient object" }],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

---

### `GET /api/patients/:id`

Requires any authenticated role.

**Success (`200 OK`):**

```json
{
  "patient": { "...": "patient object" }
}
```

- Missing patient returns `404 NOT_FOUND`.

---

### `PATCH /api/patients/:id/status`

Requires `ADMIN` or `MEDICAL`.

**Request:**

```json
{
  "status": "IN_PROGRESS"
}
```

**Success (`200 OK`):**

```json
{
  "patient": { "...": "updated patient object" }
}
```

- Invalid status returns `400 VALIDATION_ERROR`.
- Missing patient returns `404 NOT_FOUND`.
- Disallowed transition returns `409 INVALID_STATUS_TRANSITION`.

**Allowed Status Transitions:**

- `WAITING` $\rightarrow$ `IN_PROGRESS`, `TRANSFERRED`, `CANCELLED`
- `IN_PROGRESS` $\rightarrow$ `IN_EXAMINATION`, `WAITING_RESULT`, `READY_FOR_DISCHARGE`, `TRANSFERRED`, `CANCELLED`
- `IN_EXAMINATION` $\rightarrow$ `IN_PROGRESS`, `WAITING_RESULT`, `READY_FOR_DISCHARGE`, `TRANSFERRED`, `CANCELLED`
- `WAITING_RESULT` $\rightarrow$ `IN_PROGRESS`, `IN_EXAMINATION`, `READY_FOR_DISCHARGE`, `TRANSFERRED`, `CANCELLED`
- `READY_FOR_DISCHARGE` $\rightarrow$ `IN_PROGRESS`, `DISCHARGED`, `TRANSFERRED`
- `DISCHARGED`, `TRANSFERRED`, and `CANCELLED` are **terminal**.

---

## Medical Record (MED-27)

Simplified medical record: one fiche per patient (auto-created on first read from the patient’s `arrivalReason`) plus append-only clinical notes.

### Medical Record Object

```json
{
  "id": "record-id",
  "patientId": "patient-id",
  "admissionReason": "Fièvre",
  "allergies": null,
  "essentialHistory": null,
  "diagnosis": null,
  "createdAt": "2026-01-01T10:00:00.000Z",
  "updatedAt": "2026-01-01T10:00:00.000Z",
  "notes": []
}
```

- **`admissionReason`, `allergies`, `essentialHistory`, `diagnosis`:** May be `null`.

### Clinical Note Object

```json
{
  "id": "note-id",
  "medicalRecordId": "record-id",
  "content": "Patient stable, surveillance continue.",
  "authorId": "user-id",
  "author": {
    "id": "user-id",
    "firstName": "Sam",
    "lastName": "Example"
  },
  "createdAt": "2026-01-02T14:30:00.000Z"
}
```

- Notes are **append-only** (no edit or delete in this scope).

### `GET /api/patients/:patientId/medical-record`

Requires `ADMIN`, `MEDICAL`, or `SUPERVISOR`. `ADMIN_STAFF` receives `403 FORBIDDEN`.

**Success (`200 OK`):**

```json
{
  "medicalRecord": {
    "...": "medical record object with notes array"
  }
}
```

- Missing patient returns `404 NOT_FOUND`.
- Creates the fiche on first access if none exists yet.

---

### `PATCH /api/patients/:patientId/medical-record`

Requires `ADMIN` or `MEDICAL`.

**Request** (all fields optional; nullable strings clear a field):

```json
{
  "admissionReason": "Douleur thoracique",
  "allergies": "Pénicilline",
  "essentialHistory": "HTA",
  "diagnosis": "Angine"
}
```

**Success (`200 OK`):**

```json
{
  "medicalRecord": { "...": "updated medical record with notes" }
}
```

- Missing patient returns `404 NOT_FOUND`.
- Invalid input returns `400 VALIDATION_ERROR`.

---

### `POST /api/patients/:patientId/medical-record/notes`

Requires `ADMIN` or `MEDICAL`.

**Request:**

```json
{
  "content": "Nouvelle observation clinique."
}
```

**Success (`201 Created`):**

```json
{
  "note": { "...": "clinical note object" }
}
```

- Missing patient returns `404 NOT_FOUND`.
- Empty or invalid content returns `400 VALIDATION_ERROR`.

---

## Reservations

MED-30 advanced reservations: typed services, simple créneaux, overlap prevention, reschedule, cancel reason, and history. Keep scheduling simple (no full planner). MED-31 adds `GET /api/reservations/reminders` and the `/reservations/reminders` page for upcoming créneaux (today + 7 days), excluding cancelled.

### Reservation Object

```json
{
  "id": "reservation-id",
  "patientId": "patient-id",
  "serviceType": "IMAGING",
  "service": "Imaging",
  "practitioner": "Dr Example",
  "examination": "X-ray",
  "roomId": null,
  "scheduledAt": "2026-12-01T09:00:00.000Z",
  "durationMinutes": 30,
  "status": "PENDING",
  "cancelReason": null,
  "previousScheduledAt": null,
  "createdAt": "2026-01-01T10:00:00.000Z",
  "updatedAt": "2026-01-01T10:00:00.000Z"
}
```

- **Service types:** `CONSULTATION`, `EXAM`, `LAB`, `IMAGING`, `OR` (`roomId` required for `OR`).
- **Statuses:** `PENDING`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`, `POSTPONED`.
- Active statuses (`PENDING`/`CONFIRMED`/`IN_PROGRESS`/`POSTPONED`) occupy créneaux with half-open intervals. Same `serviceType` or same `roomId` conflicts return `409 RESERVATION_SCHEDULE_CONFLICT`.

---

### `POST /api/reservations`

Requires `ADMIN`, `ADMIN_STAFF`, or `MEDICAL`.

- **Required:** `patientId`, `serviceType`, `scheduledAt`, `durationMinutes`.
- **Optional:** `service` (defaults to the service-type label), `practitioner`, `examination`, `roomId`.
- `scheduledAt` must be a future ISO 8601 date-time with timezone; `durationMinutes` is 1–1440.
- Backend sets `status` to `PENDING` and writes a `CREATED` history event.

---

### `GET /api/reservations`

Requires any authenticated role.

**Optional Query Filters:**

- `date=YYYY-MM-DD` (UTC day)
- `dateFrom` / `dateTo` (inclusive UTC dates for week views)
- `status`, `serviceType`, `patientId`, `roomId`

---

### `GET /api/reservations/reminders`

Requires any authenticated role. Returns upcoming reservations for **today and the next 7 UTC days** by default (inclusive). Cancelled reservations are never included.

**Optional Query Filters:**

- `date=YYYY-MM-DD` — narrow to a single UTC day
- `serviceType`
- `status` — one of `PENDING`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `POSTPONED` (`CANCELLED` is rejected with `400 VALIDATION_ERROR`)

Postponed items keep `previousScheduledAt` (ancienne date) and `scheduledAt` (nouvelle date).

---

### `GET /api/reservations/slots`

Requires any authenticated role. Returns simple UTC slots from `08:00` to `18:00` every 30 minutes.

**Query:** `date`, `serviceType`, `durationMinutes` (default 30), optional `roomId`, optional `excludeReservationId`.

```json
{
  "items": [{ "start": "2030-06-01T08:00:00.000Z", "end": "2030-06-01T08:30:00.000Z", "available": true }]
}
```

---

### `GET /api/reservations/:id/history`

Requires any authenticated role. Returns newest-first history (`CREATED`, `UPDATED`, `RESCHEDULED`, `STATUS_CHANGED`, `CANCELLED`).

---

### `POST /api/reservations/:id/reschedule`

Requires `ADMIN`, `ADMIN_STAFF`, or `MEDICAL`.

- Body: `scheduledAt` (required), optional `durationMinutes`, optional `roomId`.
- Sets `previousScheduledAt`, moves the créneau, and sets `POSTPONED` when allowed.
- Writes a `RESCHEDULED` history event.

---

### `PATCH /api/reservations/:id`

Requires `ADMIN`, `ADMIN_STAFF`, or `MEDICAL`.

- Send one or more of: `serviceType`, `service`, `practitioner`, `examination`, `roomId`, `scheduledAt`, `durationMinutes`, `status`.
- `patientId` cannot be changed.

**Allowed Status Transitions:**

- `PENDING` → `CONFIRMED` | `CANCELLED` | `POSTPONED`
- `CONFIRMED` → `IN_PROGRESS` | `CANCELLED` | `COMPLETED` | `POSTPONED`
- `IN_PROGRESS` → `COMPLETED` | `CANCELLED`
- `POSTPONED` → `CONFIRMED` | `CANCELLED`
- `CANCELLED` and `COMPLETED` are terminal (`409 INVALID_RESERVATION_TRANSITION`).

---

### `DELETE /api/reservations/:id`

Requires `ADMIN`, `ADMIN_STAFF`, or `MEDICAL`. Soft cancellation.

- Optional body: `{ "reason": "…" }` stored on `cancelReason`.

---


## Exam Requests

An exam request tracks a clinical examination for a patient. Results are a note and/or a link/file reference only — **no PACS, LIS, or RIS integration**.

### Exam Request Object
```json
{
  "id": "exam-id",
  "patientId": "patient-id",
  "type": "BIOLOGY",
  "description": "NFS",
  "requestedAt": "2026-01-15T10:00:00.000Z",
  "priority": "ROUTINE",
  "status": "REQUESTED",
  "resultNote": null,
  "resultLink": null,
  "scheduledAt": null,
  "createdById": "user-id",
  "createdAt": "2026-01-15T10:00:00.000Z",
  "updatedAt": "2026-01-15T10:00:00.000Z"
}
```

- **Types:** `BIOLOGY`, `RADIOLOGY`, `ULTRASOUND`, `CT`, `MRI`, `OTHER`.
- **Priorities:** `ROUTINE`, `URGENT`, `STAT`.
- **Statuses:** `REQUESTED`, `SCHEDULED`, `IN_PROGRESS`, `RESULT_AVAILABLE`, `CANCELLED`.

---

### `POST /api/exams`
Requires `ADMIN`, `ADMIN_STAFF`, or `MEDICAL`.

- **Required:** `patientId`, `type`, `description`.
- **Optional:** `priority` (default `ROUTINE`), `requestedAt`, `scheduledAt`.
- If `scheduledAt` is provided, the backend sets `status` to `SCHEDULED`; otherwise `REQUESTED`.
- `createdById` is taken from the authenticated user.

**Request:**
```json
{
  "patientId": "patient-id",
  "type": "BIOLOGY",
  "description": "NFS",
  "priority": "URGENT",
  "scheduledAt": "2026-01-16T09:00:00.000Z"
}
```

**Success (`201 Created`):**
```json
{
  "examRequest": { "...": "exam request object" }
}
```

- Invalid fields return `400 VALIDATION_ERROR`.
- An unknown patient returns `404 NOT_FOUND`.

---

### `GET /api/exams`
Requires any authenticated role.

**Optional Query Filters:**
- `date=YYYY-MM-DD`: UTC calendar day on `requestedAt` or `scheduledAt`
- `status`: exam status
- `patientId`, `type`, `priority`
- `bucket=today|pending|available`:
  - `today`: exams requested or scheduled on the given (or current UTC) day
  - `pending`: `REQUESTED`, `SCHEDULED`, or `IN_PROGRESS`
  - `available`: `RESULT_AVAILABLE`

**Success (`200 OK`):**
```json
{
  "items": [{ "...": "exam request object" }]
}
```

---

### `GET /api/exams/patient/:patientId`
Requires any authenticated role. Returns the exam history for one patient (`404 NOT_FOUND` if the patient is missing).

**Success (`200 OK`):**
```json
{
  "items": [{ "...": "exam request object" }]
}
```

---

### `PATCH /api/exams/:id`
Requires `ADMIN`, `ADMIN_STAFF`, or `MEDICAL`.

- Send one or more of: `type`, `description`, `priority`, `status`, `scheduledAt`, `resultNote`, `resultLink`.
- `patientId` cannot be changed.
- Terminal statuses (`RESULT_AVAILABLE`, `CANCELLED`) cannot be modified.

**Success (`200 OK`):**
```json
{
  "examRequest": { "...": "updated exam request object" }
}
```

- Missing exam returns `404 NOT_FOUND`.
- Invalid status transitions or edits to terminal exams return `409 INVALID_EXAM_TRANSITION`.

**Allowed Status Transitions:**
- `REQUESTED` $\rightarrow$ `SCHEDULED`, `IN_PROGRESS`, `RESULT_AVAILABLE`, `CANCELLED`
- `SCHEDULED` $\rightarrow$ `IN_PROGRESS`, `RESULT_AVAILABLE`, `CANCELLED`
- `IN_PROGRESS` $\rightarrow$ `RESULT_AVAILABLE`, `CANCELLED`
- `RESULT_AVAILABLE` and `CANCELLED` are **terminal**.

---

### `POST /api/exams/:id/result`
Requires `ADMIN`, `ADMIN_STAFF`, or `MEDICAL`. Marks the exam as `RESULT_AVAILABLE`.

- Send `resultNote` and/or `resultLink` (at least one required unless already present).
- No PACS/LIS/RIS payload.

**Request:**
```json
{
  "resultNote": "Rien à signaler",
  "resultLink": "https://files.example/result.pdf"
}
```

**Success (`200 OK`):**
```json
{
  "examRequest": { "...": "exam request with status RESULT_AVAILABLE" }
}
```

---

### `DELETE /api/exams/:id`
Requires `ADMIN`, `ADMIN_STAFF`, or `MEDICAL`. Performs a **soft cancellation**.

**Success (`200 OK`):**
```json
{
  "examRequest": { "...": "exam request with status CANCELLED" }
}
```

- Repeating cancellation returns the already-cancelled exam (`200 OK`).
- Cancelling a `RESULT_AVAILABLE` exam returns `409 INVALID_EXAM_TRANSITION`.
- Missing ID returns `404 NOT_FOUND`.

---

## User Administration

All `/api/users` endpoints require an active `ADMIN` account. User responses never include `passwordHash`.

### User Object

```json
{
  "id": "user-id",
  "email": "user@example.com",
  "firstName": "Sam",
  "lastName": "Example",
  "role": "MEDICAL",
  "isActive": true,
  "createdAt": "2026-01-01T10:00:00.000Z",
  "updatedAt": "2026-01-01T10:00:00.000Z"
}
```

---

### `GET /api/users`

Requires `ADMIN`.

**Query Parameters:**

- `page`: integer $\ge 1$; default `1`
- `pageSize`: integer $1$–$100$; default `20`
- `search`: optional partial match on `email`, `firstName`, or `lastName`
- `role`: optional user role (`ADMIN`, `MEDICAL`, `ADMIN_STAFF`, `SUPERVISOR`)
- `isActive`: optional literal `true` or `false`

**Success (`200 OK`):**

```json
{
  "items": [{ "...": "user object" }],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

---

### `POST /api/users`

Requires `ADMIN`. Creates an active account.

**Request:**

```json
{
  "email": "user@example.com",
  "firstName": "Sam",
  "lastName": "Example",
  "role": "MEDICAL",
  "password": "initial-password"
}
```

- `email` is trimmed and lowercased.
- `password` length must be $1$–$128$ characters; the backend hashes it with `scrypt`.

**Success (`201 Created`):**

```json
{
  "user": { "...": "user object" }
}
```

- Duplicate email returns `409 CONFLICT`.

---

### `PATCH /api/users/:id/role`

Requires `ADMIN`.

**Request:**

```json
{
  "role": "ADMIN_STAFF"
}
```

**Success (`200 OK`):**

```json
{
  "user": { "...": "updated user object" }
}
```

- Allowed roles: `ADMIN`, `MEDICAL`, `ADMIN_STAFF`, `SUPERVISOR`.

---

### `PATCH /api/users/:id/status`

Requires `ADMIN`. Activates or deactivates the account.

**Request:**

```json
{
  "isActive": false
}
```

**Success (`200 OK`):**

```json
{
  "user": { "...": "updated user object" }
}
```

- Deactivated users cannot log in, and their existing tokens are rejected immediately.

---

### `POST /api/users/:id/password-reset`

Requires `ADMIN`. Admin-initiated password reset (there is no self-service email recovery flow).

**Request:**

```json
{
  "newPassword": "replacement-password"
}
```

**Success (`200 OK`):**

```json
{
  "user": { "...": "updated user object" }
}
```

- The response does not include password data.

---

### Administrative Safeguards & Auditing

- An administrator cannot demote or deactivate their own account (`409 SELF_MODIFICATION_FORBIDDEN`).
- The backend prevents removal or deactivation of the last active administrator (`409 LAST_ADMIN_REQUIRED`).
- User creation, role changes, activation/deactivation, and password resets are audit-logged; the API does not currently expose an audit-list endpoint.

---

## Units and Beds

### Unit Object

```json
{
  "id": "unit-id",
  "name": "Urgence Centrale",
  "kind": "EMERGENCY",
  "createdAt": "2030-01-01T10:00:00.000Z",
  "updatedAt": "2030-01-01T10:00:00.000Z"
}
```

- `kind`: `EMERGENCY` (Urgence), `OR` (Bloc), `ICU`.

### Bed Object

```json
{
  "id": "bed-id",
  "unitId": "unit-id",
  "code": "U-01",
  "type": "STANDARD",
  "status": "FREE",
  "currentPatientId": null,
  "createdAt": "2030-01-01T10:00:00.000Z",
  "updatedAt": "2030-01-01T10:00:00.000Z"
}
```

- `type`: `STANDARD`, `MONITORING`, `ISOLATION`.
- `status`: `FREE`, `OCCUPIED`, `CLEANING`, `MAINTENANCE`, `RESERVED`.
- An occupied bed cannot be assigned to another patient (`409 BED_NOT_AVAILABLE`).
- A patient already assigned to a bed cannot be assigned again (`409 PATIENT_ALREADY_ASSIGNED`); use transfer.

### Assignment History Object

```json
{
  "id": "history-id",
  "bedId": "bed-id",
  "patientId": "patient-id",
  "event": "ASSIGNED",
  "fromBedId": null,
  "toBedId": "bed-id",
  "actorUserId": "user-id",
  "createdAt": "2030-01-01T10:00:00.000Z"
}
```

- `event`: `ASSIGNED`, `TRANSFERRED`, `RELEASED`.

### `POST /api/units`

Requires `ADMIN` or `ADMIN_STAFF`.

**Request:**

```json
{
  "name": "Urgence Centrale",
  "kind": "EMERGENCY"
}
```

**Success (`201 Created`):**

```json
{
  "unit": { "...": "unit object" }
}
```

### `GET /api/units`

Requires any authenticated role.

**Success (`200 OK`):**

```json
{
  "items": [{ "...": "unit object" }]
}
```

### `POST /api/beds`

Requires `ADMIN` or `ADMIN_STAFF`. Creates a free bed attached to an existing unit.

**Request:**

```json
{
  "unitId": "unit-id",
  "code": "U-01",
  "type": "STANDARD"
}
```

- `code` is trimmed and uppercased.

**Success (`201 Created`):**

```json
{
  "bed": { "...": "bed object" }
}
```

- Unknown unit returns `404 NOT_FOUND`.
- Duplicate code in the same unit returns `409 CONFLICT`.

### `GET /api/beds`

Requires any authenticated role.

**Query:**

- `unitId` (optional)
- `status` (optional): one of the bed statuses
- `unitKind` (optional): `EMERGENCY`, `OR`, `ICU`

**Success (`200 OK`):**

```json
{
  "items": [{ "...": "bed object" }]
}
```

### `POST /api/beds/:id/assign`

Requires `ADMIN`, `ADMIN_STAFF`, or `MEDICAL`. Assigns a free or reserved bed to a patient.

**Request:**

```json
{
  "patientId": "patient-id"
}
```

**Success (`200 OK`):**

```json
{
  "bed": { "...": "occupied bed object" }
}
```

### `POST /api/beds/:id/transfer`

Requires `ADMIN`, `ADMIN_STAFF`, or `MEDICAL`. Moves the patient from the source bed to a free or reserved target bed.

**Request:**

```json
{
  "toBedId": "target-bed-id"
}
```

**Success (`200 OK`):**

```json
{
  "from": { "...": "freed source bed" },
  "to": { "...": "occupied target bed" }
}
```

### `POST /api/beds/:id/release`

Requires `ADMIN`, `ADMIN_STAFF`, or `MEDICAL`. Frees an occupied bed.

**Success (`200 OK`):**

```json
{
  "bed": { "...": "free bed object" }
}
```

### `PATCH /api/beds/:id/status`

Requires `ADMIN`, `ADMIN_STAFF`, or `MEDICAL`. Manual status change (not used for assign/transfer/release).

**Request:**

```json
{
  "status": "CLEANING"
}
```

- Invalid transitions return `409 INVALID_BED_STATUS_TRANSITION`.
- Occupied beds cannot be moved to cleaning/maintenance/reserved manually.

**Success (`200 OK`):**

```json
{
  "bed": { "...": "updated bed object" }
}
```

### `GET /api/beds/:id/history`

Requires any authenticated role. Returns assignment/transfer/release history involving this bed.

**Success (`200 OK`):**

```json
{
  "items": [{ "...": "assignment history object" }]
}
```

---

## ICU Stays

### ICU Stay Object
```json
{
  "id": "stay-id",
  "patientId": "patient-id",
  "bedId": "bed-id",
  "condition": "WATCH",
  "internalNotes": "Surveillance",
  "admittedAt": "2030-01-01T10:00:00.000Z",
  "dischargedAt": null,
  "admittedById": "user-id",
  "dischargedById": null,
  "createdAt": "2030-01-01T10:00:00.000Z",
  "updatedAt": "2030-01-01T10:00:00.000Z"
}
```

- `condition`: `STABLE`, `WATCH`, `CRITICAL`.
- Admission requires an ICU-unit bed and assigns/transfers the patient onto that bed.
- Discharge closes the stay and releases the bed when it still holds that patient.

### ICU Stay History Object
```json
{
  "id": "history-id",
  "stayId": "stay-id",
  "event": "ADMITTED",
  "previousCondition": null,
  "condition": "WATCH",
  "notes": "Surveillance",
  "actorUserId": "user-id",
  "createdAt": "2030-01-01T10:00:00.000Z"
}
```

- `event`: `ADMITTED`, `DISCHARGED`, `CONDITION_CHANGED`, `NOTES_UPDATED`.

### `POST /api/icu/stays`
Requires `ADMIN`, `ADMIN_STAFF`, or `MEDICAL`.

**Request:**
```json
{
  "patientId": "patient-id",
  "bedId": "bed-id",
  "condition": "WATCH",
  "internalNotes": "Surveillance"
}
```

- `condition` defaults to `STABLE` when omitted.

**Success (`201 Created`):**
```json
{
  "stay": { "...": "icu stay object" }
}
```

- Non-ICU bed returns `409 BED_NOT_ICU`.
- Patient already in ICU returns `409 PATIENT_ALREADY_IN_ICU`.

### `GET /api/icu/stays`
Requires any authenticated role.

**Query:**
- `activeOnly` (optional): `true` or `false`

**Success (`200 OK`):**
```json
{
  "items": [{ "...": "icu stay object" }]
}
```

### `PATCH /api/icu/stays/:id/condition`
Requires `ADMIN`, `ADMIN_STAFF`, or `MEDICAL`.

**Request:**
```json
{
  "condition": "CRITICAL"
}
```

### `PATCH /api/icu/stays/:id/notes`
Requires `ADMIN`, `ADMIN_STAFF`, or `MEDICAL`.

**Request:**
```json
{
  "internalNotes": "Commentaire interne"
}
```

### `POST /api/icu/stays/:id/discharge`
Requires `ADMIN`, `ADMIN_STAFF`, or `MEDICAL`.

**Success (`200 OK`):**
```json
{
  "stay": { "...": "discharged icu stay object" }
}
```

### `GET /api/icu/stays/:id/history`
Requires any authenticated role.

**Success (`200 OK`):**
```json
{
  "items": [{ "...": "icu stay history object" }]
}
```

---

## Exam Requests (MED-28 / MED-29)

Types: `BIOLOGY`, `RADIOLOGY`, `ULTRASOUND`, `CT`, `MRI`, `OTHER`. Priorities: `ROUTINE`, `URGENT`, `STAT`. Statuses: `REQUESTED`, `SCHEDULED`, `IN_PROGRESS`, `RESULT_AVAILABLE`, `CANCELLED`. Results are note/link only (no PACS/LIS/RIS integration).

### `GET /api/exams`

Requires any authenticated role.

**Query parameters (optional):**

- `bucket`: `today` | `pending` | `available`
- `date`: `YYYY-MM-DD`
- `status`: exam status
- `patientId`, `type`, `priority`

**Success (`200 OK`):**

```json
{ "items": [{ "...": "exam request object" }] }
```

### `GET /api/exams/:id`

Requires any authenticated role. Returns the exam with chronological result comments.

**Success (`200 OK`):**

```json
{
  "examRequest": {
    "...": "exam request object",
    "comments": [
      {
        "id": "comment-id",
        "examRequestId": "exam-id",
        "content": "Interprétation",
        "authorId": "user-id",
        "author": { "id": "user-id", "firstName": "Sam", "lastName": "Staff" },
        "createdAt": "2026-01-01T10:00:00.000Z"
      }
    ]
  }
}
```

### `POST /api/exams/:id/comments`

Requires `ADMIN`, `MEDICAL`, or `SUPERVISOR`.

**Request:**

```json
{ "content": "Commentaire sur le résultat" }
```

**Success (`201 Created`):**

```json
{
  "comment": {
    "id": "comment-id",
    "examRequestId": "exam-id",
    "content": "Commentaire sur le résultat",
    "authorId": "user-id",
    "author": { "id": "user-id", "firstName": "Sam", "lastName": "Staff" },
    "createdAt": "2026-01-01T10:00:00.000Z"
  }
}
```

Other exam routes from MED-28: `POST /api/exams`, `PATCH /api/exams/:id`, `DELETE /api/exams/:id`, `POST /api/exams/:id/result`, `GET /api/exams/patient/:patientId`.

---

## Error Format

All API errors use the following envelope:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Données invalides.",
    "details": [{ "field": "email", "message": "Adresse e-mail invalide." }]
  }
}
```

> `details` is optional.

### HTTP Status & Error Codes

| HTTP Status | Error Code(s)                                                                                  | Meaning                                                                 |
| :---------- | :--------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------- |
| `400`       | `VALIDATION_ERROR`                                                                             | Invalid body, path parameter, or query                                  |
| `400`       | `BAD_REQUEST`                                                                                  | Malformed JSON                                                          |
| `401`       | `UNAUTHENTICATED`, `INVALID_CREDENTIALS`                                                       | Missing/invalid auth, inactive account, or failed login                 |
| `403`       | `FORBIDDEN`                                                                                    | Authenticated role is not allowed                                       |
| `404`       | `NOT_FOUND`                                                                                    | Route, patient, reservation, unit, bed, or user does not exist          |
| `409`       | `CONFLICT`                                                                                     | Duplicate patient dossier/phone, user email, or bed code in unit        |
| `409`       | `INVALID_STATUS_TRANSITION`, `INVALID_RESERVATION_TRANSITION`, `INVALID_BED_STATUS_TRANSITION` | Disallowed status change                                                |
| `409`       | `BED_NOT_AVAILABLE`, `BED_NOT_OCCUPIED`, `PATIENT_ALREADY_ASSIGNED`                            | Bed assignment/transfer/release conflict                                |
| `409`       | `ROOM_SCHEDULE_CONFLICT`, `INVALID_INTERVENTION_TRANSITION`                                    | Operating room booking overlap or disallowed intervention status change |
| `409`       | `BED_NOT_ICU`, `PATIENT_ALREADY_IN_ICU`, `ICU_BED_OCCUPIED`, `ICU_STAY_ALREADY_DISCHARGED`   | ICU admission/discharge conflict                                        |
| `409`       | `CONFLICT`                                                                                   | Catalogue uniqueness conflict (reserved if a future unique key is added) |
| `409`       | `SELF_MODIFICATION_FORBIDDEN`, `LAST_ADMIN_REQUIRED`                                           | Admin safeguard triggered                                               |
| `413`       | `PAYLOAD_TOO_LARGE`                                                                            | Request body exceeds 10 KB                                              |
| `500`       | `INTERNAL_ERROR`                                                                               | Unexpected server error                                                 |

---

## Operating Rooms and Interventions (MED-22)

## Pharmacy Catalog (MED-24)

All routes require a bearer token. `ADMIN`, `MEDICAL`, `ADMIN_STAFF`, and `SUPERVISOR` can read/search; only `ADMIN` and `ADMIN_STAFF` can create, edit, or deactivate items. Categories are `MEDICATION`, `CONSUMABLE`, and `EQUIPMENT`.

- `POST /api/pharmacy/items` accepts `{ name, category, unit, quantity, alertThreshold }`; quantity and threshold must be non-negative integers. Returns `201 { "item": <PharmacyItem> }`.
- `GET /api/pharmacy/items` returns `{ "items": [...] }`; optional query parameters are `search` (case-insensitive name substring), `category`, and `active=true|false` (default is active only).
- `GET /api/pharmacy/items/:id` returns `{ "item": <PharmacyItem> }`.
- `PATCH /api/pharmacy/items/:id` accepts a non-empty subset of the creation fields and returns `{ "item": <PharmacyItem> }`.
- `PATCH /api/pharmacy/items/:id/deactivate` soft-deactivates the item and returns `{ "item": <PharmacyItem> }`.

## Pharmacy Stock Movements (MED-25)

All four roles may view movement history; `ADMIN` and `ADMIN_STAFF` may record movements. Stock changes are atomic with their immutable history record. `IN`/`OUT` movements require a positive integer quantity and an ISO 8601 `occurredAt` date with timezone; optional `comment` is limited to 1000 characters. `OUT` requires a `reason` from `USAGE`, `DISPENSING`, `LOSS`, `RETURN`, `CORRECTION`; `IN` does not accept a reason.

- `POST /api/pharmacy/items/movements` records `{ itemId, type, quantity, occurredAt, reason?, comment? }`; returns `201 { "movement": <PharmacyStockMovement> }` and adjusts the catalogue quantity.
- `GET /api/pharmacy/items/movements` returns `{ "items": [...] }`, newest first; filters: `itemId`, `type`, `dateFrom`, `dateTo` (ISO timestamps with timezone).
- `GET /api/pharmacy/items/:id/movements` returns the item’s history, newest first.

Insufficient stock returns `409 INSUFFICIENT_STOCK`; inactive/missing items or missing actor return `404 NOT_FOUND`. Quantity changes must use this endpoint, not catalogue item `PATCH`.

Stock level is derived by clients from `quantity` and `alertThreshold`: zero is `OUT_OF_STOCK`; otherwise quantity less than or equal to threshold is `LOW_STOCK`; all higher quantities are `IN_STOCK`. Invalid inputs return `400 VALIDATION_ERROR`, unauthorized/forbidden access returns `401 UNAUTHENTICATED`/`403 FORBIDDEN`, and unknown ids return `404 NOT_FOUND`. Lots, expiry dates, suppliers, purchases, and stock movement history are outside MED-24.

## Pharmacy Stock Alerts (MED-26)

All four roles may read stock alerts. Stock level remains derived and is not persisted. There are no email or SMS notifications in this scope.

- `GET /api/pharmacy/items/alerts` returns `{ "items": [...] }` for active items only.
- Default (no `stockStatus`): items in `LOW_STOCK` or `OUT_OF_STOCK`.
- Optional query parameters: `category` (`MEDICATION` | `CONSUMABLE` | `EQUIPMENT`), `stockStatus` (`IN_STOCK` | `LOW_STOCK` | `OUT_OF_STOCK`).
- Sort order: `OUT_OF_STOCK`, then `LOW_STOCK`, then `IN_STOCK`, then name ascending.
- Invalid query values return `400 VALIDATION_ERROR`.

Operating rooms are distinct from `Unit` records of kind `OR` and from beds. All routes require a bearer token. All four roles may read; `ADMIN`, `ADMIN_STAFF`, and `MEDICAL` may manage rooms and interventions.

### Operating Rooms

Statuses are `AVAILABLE`, `OCCUPIED`, `PREPARING`, `CLEANING`, and `MAINTENANCE`.

`POST /api/operating-rooms` accepts `name`, `service`, and optional `status` (defaults to `AVAILABLE`), and returns `201 { "room": <OperatingRoom> }`. `GET /api/operating-rooms` returns `200 { "items": [<OperatingRoom>] }`. `PATCH /api/operating-rooms/:id/status` accepts `{ "status": "CLEANING" }` and returns `200 { "room": <OperatingRoom> }`.

### Interventions

Statuses are `PLANNED`, `IN_PROGRESS`, `COMPLETED`, and `CANCELLED`. `POST /api/interventions` accepts `patientId`, `operatingRoomId`, `surgeon`, `scheduledAt` (ISO 8601 with timezone), and `durationMinutes` (integer 1–1440). The initial status is `PLANNED`; success is `201 { "intervention": <Intervention> }`.

`GET /api/interventions` returns `200 { "items": [<Intervention>] }` and accepts optional `date=YYYY-MM-DD`, `operatingRoomId`, and `status` filters. `date` selects interventions whose start time falls on that UTC day. `PATCH /api/interventions/:id` accepts a non-empty subset of the create fields and/or `status`, returning `200 { "intervention": <Intervention> }`. `DELETE /api/interventions/:id` soft-cancels and returns the same response shape. `GET /api/interventions/:id/history` returns `200 { "items": [<InterventionHistory>] }` newest first; each entry includes `action`, `snapshot`, `actorUserId`, and `createdAt`.

Allowed transitions: `PLANNED` → `IN_PROGRESS` or `CANCELLED`; `IN_PROGRESS` → `COMPLETED` or `CANCELLED`; `COMPLETED` and `CANCELLED` are terminal. `PLANNED` and `IN_PROGRESS` reserve a room. Time slots are half-open `[start, end)`, which allows back-to-back bookings. Overlaps return `409 ROOM_SCHEDULE_CONFLICT`; invalid transitions return `409 INVALID_INTERVENTION_TRANSITION`. Invalid input returns `400 VALIDATION_ERROR`; missing patient, room, or intervention returns `404 NOT_FOUND`.
