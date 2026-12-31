# Aurelia Estates

A modern, responsive, full-stack real estate platform with secure authentication, granular role-based access control (RBAC), a property catalogue with advanced search, and a comprehensive administration console.

Visual direction is inspired by [sula.ink](https://sula.ink/) (fluid gradients, glassmorphism, tactile motion), [cooth.com](https://cooth.com/) (editorial typography, numbered sections, proof metrics) and [phenomenonstudio.com](https://phenomenonstudio.com/) (structured proof-driven bands, tabbed showcases, dark/light contrast).

---

## Features

### Public experience
- **Editorial landing page** with full-bleed architectural hero, floating quick-search glass bar, city marquee, proof metrics, signature listing grid, interactive tabbed showcase, and dark/light alternating bands.
- **Property catalogue** (`/properties`) with live keyword search, transaction type (sale/lease), property type, city, price range, bedroom/bathroom minimums, amenity filter, sorting, pagination, and a mobile filter drawer.
- **Property detail pages** with image gallery, full description, specifications, amenity grid, location, similar homes, favourite toggle, and an enquiry form.
- **About** and **Contact** pages, custom 403/empty states, and smooth Framer Motion transitions throughout.

### Authentication & account
- Registration, login, logout, **password reset** via time-limited single-use token, change-password (invalidates other sessions), "remember me" (7-day / 30-day sessions), and profile editing.
- bcrypt password hashing (12 rounds by default), account lockout after 5 failed attempts (15 minutes), HTTP-only `SameSite=Lax` session cookies with SHA-256 hashed session IDs in SQLite, and session rotation on authentication.
- Private client area (`/account`) with profile, security settings, access-level summary, and enquiry history; saved residences (`/saved`).

### Role-Based Access Control (RBAC)
Three system roles with 15 atomic permissions stored in `roles`, `permissions`, and `role_permissions`:

| Role | Capabilities |
| --- | --- |
| **Admin** | Full platform control: users, roles & permission matrices, all listings, inquiries, audit logs, analytics |
| **Agent** | Create/edit/publish/unpublish/delete **own** listings, manage inquiries, view own analytics |
| **Customer** | Browse published listings, save favourites, submit inquiries |

- Permissions are checked on **every protected API route** (`requirePermission`), and ownership is enforced on agent listing mutations.
- Frontend route guards and conditional navigation mirror server permissions; the server remains the source of truth.
- Administrators can create custom roles and edit permission assignments for non-system roles.

### Admin dashboard (`/dashboard`)
Tabbed control room with RBAC-filtered navigation:
- **Overview** — KPI cards, 14-day activity chart, recent audit events.
- **Properties** — searchable table, create/edit modal with image library & amenity picker, publish/unpublish, delete.
- **Inquiries** — full inbox with status workflow (`new` → `contacted` → `closed`).
- **Users** — create users, change roles, activate/deactivate (revokes sessions), delete.
- **Roles & Permissions** — role cards, custom role creation, interactive permission matrix.
- **Audit Log** — actor, action, entity, result, IP address, and timestamp for security-relevant events.

### Security controls
| Control | Implementation |
| --- | --- |
| Password hashing | `bcryptjs`, 12 rounds (configurable) |
| SQL injection | Parameterized `better-sqlite3` prepared statements everywhere; Zod query validation |
| XSS | React auto-escaping; no `dangerouslySetInnerHTML`; `helmet` security headers |
| CSRF | Session-bound / server-side issued CSRF token (`X-CSRF-Token`) + double-submit cookie check + `Origin` check; rotated on login/register/logout. Resilient when third-party cookies are blocked in embedded previews. |
| Rate limiting | `express-rate-limit` on API, auth, login, inquiries, and writes; per-account lockout |
| Sessions | Random 256-bit tokens, hashed at rest, `HttpOnly`, `SameSite=Lax`, `Secure` in production, expiry & sliding refresh |
| Input validation | Zod schemas on all JSON bodies and query strings; request size limit (256 kb) |
| Audit logging | Append-only `audit_logs` table for auth, property, inquiry, user, and role changes |
| Secrets hygiene | `.env` excluded via `.gitignore`; `.env.example` ships with placeholders only |

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, React Router 6, Vite 6, Tailwind CSS 3, Framer Motion, Lucide Icons |
| Backend | Node.js 20+, Express 4, Zod, bcryptjs, Helmet, compression, cookie-parser, express-rate-limit, Nodemailer |
| Database | SQLite via `better-sqlite3` (WAL mode, foreign keys enforced) |
| Tests | `node:test` + Supertest |
| Fonts | Instrument Serif, DM Sans, JetBrains Mono (self-hosted via `@fontsource`, works offline) |

---

## Getting started

### Prerequisites
- Node.js **20+** and npm **10+**
- Build toolchain (`python3`, `make`, `g++`) for `better-sqlite3` if no prebuilt binary is available

### Installation
```bash
git clone <your-repo-url> aurelia-estates
cd aurelia-estates
npm install
cp .env.example .env
```

### Environment variables
See `.env.example`. Key variables:

| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | No | `development` or `production` (default `development`) |
| `PORT` | No | Server port (default `3000`) |
| `HOST` | No | Bind address (default `0.0.0.0`) |
| `DATABASE_PATH` | No | SQLite file path (default `./data/aurelia.db`) |
| `APP_URL` | No | Public origin for reset links (default `http://localhost:5173` in dev) |
| `BCRYPT_ROUNDS` | No | bcrypt cost factor (default `12`) |
| `COOKIE_SAMESITE` | No | Cookie `SameSite` policy: `lax` (default), `strict`, or `none`. Use `none` when the app is embedded in a cross-site iframe (requires HTTPS). |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | No | Enable real password-reset emails. Without SMTP, development mode returns `devResetUrl` in the API response so the flow can be tested locally. |

Never commit `.env` or any credential file.

### Run in development
```bash
npm run dev
```
This runs the API (`node --watch server/index.js`, port 3000) and Vite dev server (port 5173, proxying `/api` to 3000) concurrently. Open `http://localhost:5173`.

The database schema is initialized and seeded automatically on first start. To seed manually: `npm run seed`.

### Demo accounts (created by the seeder)
| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@aurelia.estates` | `Admin@2026Secure!` |
| Agent | `agent@aurelia.estates` | `Agent@2026Secure!` |
| Customer | `customer@aurelia.estates` | `Customer@2026Secure!` |

The login page includes one-click demo credential buttons. **Change these passwords before any real deployment.**

### Build & run in production
```bash
npm run build
npm start
```
Express serves the compiled `dist/` SPA and the API on the same origin (`PORT`, default 3000). Set `NODE_ENV=production`, a strong `APP_URL`, and valid SMTP credentials.

### Tests
```bash
npm test
```
Covers CSRF enforcement (including blocked-cookie scenarios), public filtering, registration least privilege, customer/agent/admin authorization boundaries, ownership checks, SQLi neutralization, input validation, and single-use password reset tokens.

---

## Architecture

```
aurelia-estates/
├── index.html                  # SPA entry
├── vite.config.js              # Dev server + /api proxy
├── tailwind.config.js          # Design tokens (palette, type, motion)
├── public/
│   ├── favicon.svg
│   └── images/                 # Optimized architectural photography
├── server/
│   ├── config.js               # Environment-driven configuration
│   ├── db.js                   # SQLite connection + schema (DDL)
│   ├── seed.js                 # Permissions, roles, demo users, 10 listings
│   ├── app.js                  # Express middleware & route composition
│   ├── index.js                # Process entry point
│   ├── middleware/
│   │   ├── auth.js             # Session loading, requireAuth, requirePermission
│   │   ├── validate.js         # Zod request validator
│   │   └── error.js            # Centralized error mapping
│   ├── security/
│   │   ├── password.js         # bcrypt, token generation, hashing, slugify
│   │   ├── csrf.js             # Server-issued/session-bound CSRF + Origin check
│   │   ├── rateLimit.js        # Rate limiters & client descriptors
│   │   └── audit.js            # Audit event writer
│   ├── routes/
│   │   ├── auth.js             # Auth, sessions, password reset, profile
│   │   ├── properties.js       # Public catalogue & detail
│   │   ├── adminProperties.js  # RBAC/ownership-enforced listing CRUD
│   │   ├── inquiries.js        # Public submission, client & staff views
│   │   ├── favorites.js        # Client saved homes
│   │   └── admin.js            # Overview, users, roles, permissions, audit
│   ├── utils/                  # Property serialization, mailer
│   └── validation/schemas.js   # Zod schemas
├── src/
│   ├── main.jsx / App.jsx      # Providers, router, layout
│   ├── index.css               # Design system, glassmorphism, utilities
│   ├── lib/api.js              # CSRF-aware fetch wrapper, formatters
│   ├── context/AuthContext.jsx # Client auth & permission helpers
│   ├── components/             # Navbar, Footer, PropertyCard, guards, Toast
│   └── pages/                  # Home, Properties, PropertyDetail, Auth,
│       └── dashboard/          # Account, Saved, About, Contact, Dashboard
├── tests/api.test.js           # Integration & security test suite
├── .env.example
├── .gitignore
└── README.md
```

### Data model
`roles`, `permissions`, `role_permissions`, `users`, `sessions`, `password_reset_tokens`, `properties`, `favorites`, `inquiries`, `audit_logs` — all with primary/foreign keys and relevant indexes. Property images and amenities are stored as validated JSON arrays; all user-supplied strings go through Zod trimming and length limits.

---

## Deployment

### Single-server (VPS / container)
```bash
npm ci
cp .env.example .env    # set NODE_ENV=production, APP_URL, SMTP_*, BCRYPT_ROUNDS
npm run build
npm start
```
Run behind a TLS-terminating reverse proxy (Nginx/Caddy) so cookies are sent with `Secure`. Persist the `data/` directory across deploys and back up the SQLite file regularly. Example Nginx location block:

```nginx
location / {
  proxy_pass http://127.0.0.1:3000;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;
}
```

### Platform notes
- Set `APP_URL` to the public HTTPS origin so password-reset links resolve correctly.
- Because sessions and audit logs live in SQLite, run **one application instance** per database file (or migrate to PostgreSQL for multi-node horizontal scaling; the route/middleware boundary is database-agnostic apart from `server/db.js`).
- Configure SMTP for password reset delivery in production; without it, reset emails are not sent.
- Rotate demo passwords and restrict admin/agent account creation to trusted operators.

---

## License
MIT — see [LICENSE](./LICENSE).
