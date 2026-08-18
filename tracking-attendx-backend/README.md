# Attendance & Screen Monitoring — Backend

Node.js + Express + MongoDB backend for:
- Admin panel to create/edit/delete employee (user) accounts, organized by department
- New user credentials are emailed automatically when created
- User check-in / check-out with automatic working-hours calculation
- Screenshot and screen-recording upload endpoints, tied to the active check-in session

## ⚠️ Important — read this first

**This backend cannot capture screenshots or record a user's screen by itself.**
A server has no access to what's happening on someone else's computer. Actual
capturing must happen on the **client side** — either:
- A browser tab kept open, running JavaScript (`getDisplayMedia` for screen
  recording, `html2canvas`/similar or the Screen Capture API for screenshots), or
- A lightweight desktop agent app (Electron, or a native app)

That client is responsible for:
1. Calling `GET /api/attendance/config` to know the screenshot interval (minutes)
2. Starting a timer that takes a screenshot every N minutes **while the user is
   checked in**, and uploading each one via `POST /api/attendance/screenshot`
3. Recording the screen and uploading it (in full or in chunks) via
   `POST /api/attendance/recording`
4. Stopping all of this the moment the user checks out

This backend's job is to **store, organize, and serve** that data, and to run
the check-in/check-out/working-hours logic — not to do the actual capturing.

## Setup

```bash
npm install
cp .env.example .env
# fill in .env: MONGO_URI, JWT_SECRET, SMTP_*, CLOUDINARY_*, FIRST_ADMIN_*
npm start
```

`FIRST_ADMIN_NAME` / `FIRST_ADMIN_EMAIL` / `FIRST_ADMIN_PASSWORD` in `.env` are
now **optional**. If set, and no Admin exists yet, one is auto-created on
first boot. If left unset, just use `POST /api/admin/register` instead (see
below) — either way, only one admin can ever exist.

## Auth model

Two separate account types, sharing the same JWT middleware:
- **Admin** — exactly ONE admin account allowed in the whole system.
  Registers once at `POST /api/admin/register`, then logs in at
  `POST /api/admin/login`. Manages users.
- **User** (employee) — created only by the admin (no self-registration),
  logs in at `POST /api/auth/login`, does check-in/out.

Both send `Authorization: Bearer <token>` on subsequent requests.

### Admin flow (only one admin, ever)

1. `GET /api/admin/exists` → `{ exists: false }` on a fresh DB. Frontend uses
   this to show the "Register Admin" screen instead of "Login".
2. `POST /api/admin/register` with `{ name, email, password, confirmPassword }`
   → validates `password === confirmPassword` (min 6 chars), creates the
   one-and-only admin, and returns a token (auto-logged-in after register —
   frontend can go straight to the admin dashboard, or send them to login).
3. Once an admin exists, `/register` **always** rejects with `403 "Admin
   already exists..."` — even if the request looks otherwise valid, and even
   under a race condition (enforced at the database level via a unique
   index, not just an application check). This is where a *second* person
   trying to register hits the "admin already exists" message.
4. From then on, admin logs in with `POST /api/admin/login` — just
   `{ email, password }` — which returns a token, and the frontend opens the
   admin dashboard using that token on subsequent requests
   (`Authorization: Bearer <token>`).
5. Logged-in admin creates employee accounts via `POST /api/admin/users` —
   this is the *only* way user accounts get created; there's no public
   `/register` for employees.
6. Employees log in with the emailed credentials at `POST /api/auth/login`,
   then check in, get monitored (screenshots/recordings), and check out —
   the admin can view all of that under `/api/admin/attendance/*`.

## API Endpoints

### Admin auth
| Method | Route | Description |
|---|---|---|
| GET | `/api/admin/exists` | Check whether an admin account already exists (public) |
| POST | `/api/admin/register` | Register the one-and-only admin (works only if no admin exists yet) |
| POST | `/api/admin/login` | Admin login |
| GET | `/api/admin/me` | Current admin profile |

### Admin — user management
| Method | Route | Description |
|---|---|---|
| POST | `/api/admin/users` | Create a user (name, email, password, department) — emails credentials |
| GET | `/api/admin/users` | List all users (supports `?department=` and `?search=`) |
| GET | `/api/admin/users/:id` | Get one user |
| PUT | `/api/admin/users/:id` | Edit user (name, department, isActive, optionally password) |
| DELETE | `/api/admin/users/:id` | Delete a user |
| POST | `/api/admin/users/:id/resend-credentials` | Re-send login email with a new password (body: `{ newPassword }`) |

### User auth
| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/login` | User login (with emailed credentials) |
| GET | `/api/auth/me` | Current user profile |

### Attendance (logged-in user)
| Method | Route | Description |
|---|---|---|
| GET | `/api/attendance/config` | Get screenshot interval (public) |
| POST | `/api/attendance/checkin` | Check in — starts today's session |
| POST | `/api/attendance/checkout` | Check out — computes total working time |
| GET | `/api/attendance/status` | Today's check-in status |
| POST | `/api/attendance/screenshot` | Upload a screenshot (multipart, field: `screenshot`) |
| POST | `/api/attendance/recording` | Upload a screen recording (multipart, field: `recording`, body: `startedAt`, optional `endedAt`, `durationSeconds`) |
| GET | `/api/attendance/history?from=&to=` | My attendance history |
| GET | `/api/attendance/session/:id` | Full detail (screenshots + recordings) of one of my sessions |

### Admin — attendance monitoring
| Method | Route | Description |
|---|---|---|
| GET | `/api/admin/attendance?date=&department=&userId=` | Overview of check-ins (default: today) |
| GET | `/api/admin/attendance/:userId/history?from=&to=` | One user's history |
| GET | `/api/admin/attendance/session/:id` | Full detail (screenshots + recordings) of any session |

## Deploying to Render

1. Push this repo to GitHub
2. On Render: New → Web Service → connect the repo
3. Build command: `npm install`
4. Start command: `npm start`
5. Add all variables from `.env.example` in Render's Environment settings
6. Deploy
