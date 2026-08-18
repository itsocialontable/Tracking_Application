# AttendX — Admin Panel

React + Vite admin panel for the AttendX attendance/monitoring API. Register the
one admin account → sign in → create employees → watch live attendance.

## Kya-kya bana hai

- **Register / Login** — pehli baar khulne par app khud check karta hai
  (`GET /api/admin/exists`) ki admin account already hai ya nahi, aur us
  hisaab se Register ya Login screen dikhata hai.
- **Dashboard** — aaj ka live status: kitne log working hain, break par hain,
  checked-out hain, waqt ka "presence bar" ke saath.
- **Employees** — list, search, add naya employee (create), edit (name /
  department / active-status / password), resend-credentials, delete.
- **Attendance** — sab employees ke attendance records, per-session detail
  page (screenshots + break timeline).

## Setup

```bash
npm install
cp .env.example .env
# .env me apne backend ka base URL daal do (bina /api ke, wo khud add ho jata hai)
# VITE_API_BASE_URL=http://localhost:4000

npm run dev
```

App `http://localhost:5173` par khulega.

Agar aapka backend CORS allow nahi karta to `vite.config.js` me diya hua
`server.proxy` wala comment uncomment kar dein, aur `.env` me
`VITE_API_BASE_URL` blank chhod dein — tab requests `/api/...` par hi jayengi
aur Vite unhe proxy kar dega.

## Production build

```bash
npm run build
npm run preview   # local preview of the built app
```

`dist/` folder ban jayega — usi ko kisi bhi static host (Netlify, Vercel,
Nginx, S3, etc.) par deploy kar dein.

## API assumptions (PDF ke against)

- Login response `{ data: { token, admin } }` — token ko
  `localStorage` (`attendx_admin_token`) me store kiya jata hai aur har
  request ke saath `Authorization: Bearer <token>` header me bhejta hai.
- Har GET/POST list/detail response `{ data: ... }` wrap maan kar unwrap
  kiya gaya hai (`src/api/client.js` ka `unwrap()` helper) — agar aapka
  backend wrap nahi karta, ye fallback me raw response bhi handle kar leta
  hai, lekin field names (jaise employee list ka exact shape, attendance
  record ka shape) backend se match hone chahiye. Agar kahin field-name
  mismatch aaye to `src/api/admin.js` aur jahan display ho raha hai wahan
  (`Dashboard.jsx`, `Users.jsx`, `Attendance.jsx`, `UserDetail.jsx`,
  `AttendanceSession.jsx`) chhote se adjustments karne padenge.
- 401 aane par app khud user ko logout karke `/login` bhej deta hai.

## Project structure

```
src/
  api/            # axios client + all /api/admin/* calls
  context/        # AuthContext (session state)
  components/     # Sidebar, Modal, PresenceBar, StatusBadge, Toast, ...
  pages/          # Login, Register, Dashboard, Users, UserDetail,
                  # Attendance, AttendanceSession
  styles/         # design tokens (colors, type, spacing)
```
