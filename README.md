# TaskFlow — Full-Stack Kanban & Calendar Dashboard

A clean, full-stack project management application built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **FastAPI**, and **SQLite**.

## Features (Milestone 1)
- **Kanban Task Board:** Organize tasks across **Backlog**, **In Progress**, **Review**, and **Done** with one-click status moves, priority badges, and tags.
- **Synchronized Calendar View:** Switch between **Board** and **Calendar** views to inspect due dates across the month.
- **Task Creation & Deletion:** Add new tasks with title, description, priority, due date, and status — synced live to FastAPI + SQLite (with graceful local demo fallback when the backend is offline).
- **Automated REST API & Tests:** FastAPI CRUD endpoints (`/api/health`, `/api/tasks`) with OpenAPI Swagger docs at `/docs` and a `pytest` suite.
- **CI Pipeline:** GitHub Actions runs `pytest` for the backend plus `eslint` and `next build` for the frontend on every push and PR.

## Architecture

```text
taskflow-board/
├── backend/              # FastAPI + Pydantic + SQLite + pytest
│   ├── app/
│   │   ├── main.py       # REST API routes & CORS
│   │   ├── models.py     # Pydantic schemas
│   │   └── store.py      # SQLite persistence & seed data
│   └── tests/test_api.py # Automated API tests
├── frontend/             # Next.js 16 + TypeScript + Tailwind v4
│   └── src/
│       ├── app/page.tsx  # Kanban board & calendar dashboard
│       ├── lib/api.ts    # Typed API client with offline fallback
│       └── types/task.ts # Shared TypeScript types
├── docker-compose.yml    # One-command local full-stack runner
└── .github/workflows/    # Automated backend + frontend CI
```

## Quick Start

### Option 1: Docker Compose
```bash
docker compose up
```
- Frontend: `http://localhost:3000`
- Backend API Docs: `http://localhost:8000/docs`

### Option 2: Run Manually

**Backend:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

**Run backend tests:**
```bash
pytest -v
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

## Next Milestones
- [ ] Milestone 2: Drag-and-drop card reordering & edit-task modal
- [ ] Milestone 3: PostgreSQL + Alembic migrations & JWT authentication
- [ ] Milestone 4: Search/filter bar, live demo deployment, and Playwright E2E tests

---
Built by **Anil Kumar** · [Portfolio](https://goswamianil01.github.io/anil-kumar-portfolio/) · [GitHub](https://github.com/GoswamiAnil01)
