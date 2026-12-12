# Taskly API Testing Guide (Postman)

You can either **import** [Taskly.postman_collection.json](./Taskly.postman_collection.json) directly into Postman (recommended) or create the requests manually using the steps below.

---

## 1. Prerequisites

Start PostgreSQL, apply migrations, and start the backend server from the repository root:

```sh
make db-up
make migrate-up
make dev
```

Base URL: `http://localhost:8080`

---

## 2. Quick Setup in Postman

### Option A: Import the Collection (Fastest)
1. Open Postman → click **Import** (top left).
2. Select `docs/Taskly.postman_collection.json`.
3. After **Register** or **Login**, the backend sets an `HttpOnly`, `SameSite=Lax` cookie (`taskly_token`). Postman's Cookie Jar automatically sends `taskly_token` on subsequent requests to `http://localhost:8080`.
4. The collection defines `base_url` (`http://localhost:8080`) and `task_id` (auto-saved after **Create Task**).

### Option B: Manual Environment Variables
Create a Postman Environment (e.g. `Taskly Local`) with:
- `base_url` = `http://localhost:8080`
- `task_id` = *(leave blank — populated after Create Task)*

*(Protected routes read the `taskly_token` `HttpOnly` cookie automatically, and also accept `Authorization: Bearer <token>` if needed. Call `POST /api/v1/auth/logout` to clear the cookie.)*

---

## 3. Endpoints Checklist

### 1. Health Check
- **Method & URL:** `GET {{base_url}}/health`
- **Auth:** No Auth
- **Expected (`200 OK`):**
  ```json
  { "status": "ok" }
  ```

---

### 2. Register User
- **Method & URL:** `POST {{base_url}}/api/v1/auth/register`
- **Auth:** No Auth
- **Body → raw → JSON:**
  ```json
  {
    "name": "Sai",
    "email": "sai@example.com",
    "password": "password123"
  }
  ```
- **Scripts → Post-response** *(auto-saves `token`)*:
  ```javascript
  if (pm.response.code === 201) {
    const res = pm.response.json();
    pm.collectionVariables.set("token", res.token);
  }
  ```
- **Expected (`201 Created`):** returns `token` and `user` (`id`, `name`, `email`, `created_at`).

---

### 3. Login User
- **Method & URL:** `POST {{base_url}}/api/v1/auth/login`
- **Auth:** No Auth
- **Body → raw → JSON:**
  ```json
  {
    "email": "sai@example.com",
    "password": "password123"
  }
  ```
- **Scripts → Post-response**:
  ```javascript
  if (pm.response.code === 200) {
    const res = pm.response.json();
    pm.collectionVariables.set("token", res.token);
  }
  ```
- **Expected (`200 OK`):** returns `token` and `user`.

---

### 4. Get Current Profile
- **Method & URL:** `GET {{base_url}}/api/v1/auth/me`
- **Auth:** Bearer Token → `{{token}}`
- **Expected (`200 OK`):**
  ```json
  {
    "id": "<uuid>",
    "name": "Sai",
    "email": "sai@example.com",
    "created_at": "2026-12-12T..."
  }
  ```

---

### 5. Create Task
- **Method & URL:** `POST {{base_url}}/api/v1/tasks`
- **Auth:** Bearer Token → `{{token}}`
- **Body → raw → JSON:**
  ```json
  {
    "title": "Build auth API",
    "description": "Wire JWT middleware",
    "priority": "HIGH",
    "due_date": "2026-12-20T18:00:00Z"
  }
  ```
  *(Optional `status`: `TODO` | `IN_PROGRESS` | `REVIEW` | `DONE`, defaults to `TODO`. Optional `priority`: `LOW` | `MEDIUM` | `HIGH`, defaults to `MEDIUM`.)*
- **Scripts → Post-response** *(auto-saves `task_id`)*:
  ```javascript
  if (pm.response.code === 201) {
    const res = pm.response.json();
    pm.collectionVariables.set("task_id", res.id);
  }
  ```
- **Expected (`201 Created`):** returns the created task JSON including `id` and `user_id`.

---

### 6. List / Filter Tasks
- **Method & URL:** `GET {{base_url}}/api/v1/tasks`
- **Auth:** Bearer Token → `{{token}}`
- **Params tab (all optional):**
  - `status`: `TODO` | `IN_PROGRESS` | `REVIEW` | `DONE`
  - `priority`: `LOW` | `MEDIUM` | `HIGH`
  - `search`: e.g. `auth`
  - `sort_by`: `due_date_asc` | `due_date_desc` | `created_at_asc` | `created_at_desc`
  - `page`: e.g. `1` (default `1`)
  - `limit`: e.g. `20` (default `20`, max `100`)
- **Expected (`200 OK`):** JSON array of tasks belonging to the authenticated user.

---

### 7. Get Task by ID
- **Method & URL:** `GET {{base_url}}/api/v1/tasks/{{task_id}}`
- **Auth:** Bearer Token → `{{token}}`
- **Expected (`200 OK`):** single task object.

---

### 8. Full Update Task (`PUT`)
- **Method & URL:** `PUT {{base_url}}/api/v1/tasks/{{task_id}}`
- **Auth:** Bearer Token → `{{token}}`
- **Body → raw → JSON** *(`title`, `status`, and `priority` are required)*:
  ```json
  {
    "title": "Build auth API v2",
    "description": "Updated description",
    "status": "IN_PROGRESS",
    "priority": "MEDIUM",
    "due_date": "2026-12-22T18:00:00Z"
  }
  ```
- **Expected (`200 OK`):** updated task object.

---

### 9. Update Task Status Only (`PATCH`)
- **Method & URL:** `PATCH {{base_url}}/api/v1/tasks/{{task_id}}`
- **Auth:** Bearer Token → `{{token}}`
- **Body → raw → JSON:**
  ```json
  {
    "status": "DONE"
  }
  ```
- **Expected (`200 OK`):** updated task object with `"status": "DONE"`.

---

### 10. Delete Task
- **Method & URL:** `DELETE {{base_url}}/api/v1/tasks/{{task_id}}`
- **Auth:** Bearer Token → `{{token}}`
- **Expected (`204 No Content`):** empty body.

---

## 4. Error & Isolation Cases to Test in Postman

1. **Duplicate email (`409 Conflict`):** Send **Register User** a second time with the same email.
2. **Invalid credentials (`401 Unauthorized`):** Send **Login User** with a wrong password.
3. **Missing/invalid token (`401 Unauthorized`):** Set Auth to **No Auth** on **Get Current Profile** or **List Tasks**.
4. **Bad UUID (`400 Bad Request`):** Request `GET {{base_url}}/api/v1/tasks/not-a-uuid`.
5. **User isolation (`404 Not Found`):** Register a second user (`other@example.com`), use their token, and try `GET {{base_url}}/api/v1/tasks/{{task_id}}` from the first user — should return `404 task not found`.
