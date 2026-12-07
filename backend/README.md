# LUXE - Premium Fashion E-Commerce Platform

## Backend Setup

```bash
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
# Edit .env with your Supabase credentials
alembic upgrade head
python seed.py
python app.py
```

## Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Visit http://localhost:5173

Admin panel: http://localhost:5173/admin
