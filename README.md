# LUXE — Premium Fashion E-Commerce

A full-stack e-commerce store: **React + Vite** frontend, **FastAPI + SQLAlchemy** backend,
**SQLite** (dev) / **PostgreSQL** (production) data layer.

```
.
├── backend/    FastAPI app (routers, models, seed, Dockerfile)
├── frontend/   Vite + React + TS SPA (vercel.json included)
├── docker-compose.yml   local dev / preview (both services)
└── .gitignore
```

---

## Quick start (local)

### 1. Backend
```bash
cd backend
python -m venv .venv
.venv/Scripts/pip install -r requirements.txt      # Windows (.venv/Scripts/...)
.venv/bin/pip install -r requirements.txt          # macOS/Linux

# copy + edit secrets
cp .env.example .env

python seed.py          # creates admin user, categories, products, banners
python -m uvicorn app:app --reload                # API on http://localhost:8000
```
Admin login (from `seed.py`): `haseebdeveloper786@gmail.com` / `776830010112007raza`

### 2. Frontend
```bash
cd frontend
npm install
npm run dev           # http://localhost:5173  (proxies /api -> :8000)
```

That's it for local. Open the store at **http://localhost:5173**.

---

## Configuration

All backend config lives in `backend/.env` (copy `.env.example` and fill it in).
Key vars:

| Var | What it does | Default |
|-----|--------------|---------|
| `database_url` | DB connection. SQLite (dev) or Postgres (prod). | `sqlite+aiosqlite:///./luxe.db` |
| `secret_key` | **JWT signing key — MUST be random ≥32 chars in prod.** | dev placeholder |
| `cors_origins` | Comma-separated frontend origins allowed to call the API. | `http://localhost:5173,http://localhost:3000` |
| `google_client_id` | Google OAuth client id (blank = disable). | |
| `smtp_host` / `smtp_user` / `smtp_password` | Email (password reset). Blank = disabled. | |

> Generate a production secret key:
> `python -c "import secrets; print(secrets.token_urlsafe(64))"`

Frontend reads two optional env vars (see `frontend/.env.local` or `.env.production`):

| Var | What it does |
|-----|--------------|
| `VITE_API_BASE` | Deployed backend base URL, e.g. `https://your-api.onrender.com/api`. Leave unset to use same-origin `/api`. |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth client id for "Continue with Google". |

---

## Production deployment

Pick any platform; both services are standard.

### Frontend (Vercel)
1. Push the repo to GitHub.
2. Import it in Vercel, set **Framework = Vite**, build `npm run build`, output `dist`.
   `frontend/vercel.json` is already in place for SPA rewrites.
3. Add env vars on Vercel: `VITE_API_BASE` = your live backend URL + `/api`,
   and `VITE_GOOGLE_CLIENT_ID` if using Google sign-in.
4. Add the Vercel URL to the backend's `cors_origins`.

### Backend
Any of these work with the included `backend/Dockerfile` / `requirements.txt`:
- **Render / Railway / Fly.io** — start cmd `uvicorn app:app --host 0.0.0.0 --port 8000`.
- **A VPS** — `pip install -r requirements.txt` then the same uvicorn cmd behind nginx.

For production, use **PostgreSQL** instead of SQLite:
```
DATABASE_URL=postgresql://USER:PASS@HOST:5432/luxe
SECRET_KEY=<random>
CORS_ORIGINS=https://your-store.vercel.app
```

### Payments & email
- Payments are **Cash on Delivery** only at the moment. To add Stripe / JazzCash /
  EasyPaisa, wire a gateway into `backend/routers/orders.py` and expose a payment step
  on the checkout page.
- Fill the `smtp_*` vars to enable password-reset email.

---

## Seeding

| Script | What it does |
|--------|--------------|
| `python seed.py` | **Main.** Creates the admin user, categories, products, variants, hero banners. |
| `python seed_reviews.py` | Adds sample product reviews. Run after `seed.py`. |

`seed_db.py` is a legacy duplicate of `seed.py` (earlier, lighter version) —
`seed.py` is the one to run.

---

## Launch checklist

Before you go live, tick these:

- [ ] `secret_key` set to a random ≥32-char value
- [ ] `cors_origins` includes your real production frontend domain
- [ ] Production database (Postgres) configured and migrated
- [ ] `.env` and all secrets **not** committed (`.gitignore` covers this)
- [ ] `VITE_API_BASE` set on the frontend host to point at the live API
- [ ] Google OAuth configured + authorized origins if enabling "Continue with Google"
- [ ] SMTP vars set (or accept that reset email is disabled)
- [ ] Payment method confirmed (currently COD-only)
- [ ] Admin credentials changed from the seed defaults
- [ ] Frontend build succeeds: `npm run build`

---

## Notes
- The repo has **no `.gitignore` previously**; one now lives at the project root covering
  `.env`, databases, venvs, node_modules, uploads, and logs.
- An empty root `app.db` and a stale root `luxe.db` are leftover dev artifacts — the real
  database is `backend/luxe.db`.
- The Vite config is `vite.config.ts`. `vite.config.js` / `vite.config.d.ts` are leftover
  duplicates.
