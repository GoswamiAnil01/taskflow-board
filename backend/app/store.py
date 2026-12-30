import os
import sqlite3
import uuid
from datetime import datetime, timezone
from typing import Optional

from .models import Task, TaskCreate, TaskUpdate

DEFAULT_DB_PATH = os.environ.get("TASKFLOW_DB_PATH", "taskflow.db")

SEED_TASKS = [
    {
        "title": "Design OAuth2 login flow",
        "description": "Add Google & GitHub sign-in wireframes and session token contract.",
        "status": "in_progress",
        "priority": "high",
        "due_date": "2027-01-03",
        "tag": "Auth",
    },
    {
        "title": "Set up FastAPI OpenAPI schema",
        "description": "Document request/response models for frontend TypeScript client.",
        "status": "done",
        "priority": "high",
        "due_date": "2026-12-31",
        "tag": "Backend",
    },
    {
        "title": "Build calendar date picker filter",
        "description": "Sync clicking a calendar date cell to highlight matching tasks.",
        "status": "backlog",
        "priority": "medium",
        "due_date": "2027-01-06",
        "tag": "Frontend",
    },
    {
        "title": "Review responsive mobile spacing",
        "description": "Check horizontal board scrolling and modal padding at 360px.",
        "status": "review",
        "priority": "medium",
        "due_date": "2027-01-04",
        "tag": "UI/UX",
    },
    {
        "title": "Add GitHub Actions CI matrix",
        "description": "Run pytest for backend and eslint + build for frontend on every PR.",
        "status": "in_progress",
        "priority": "medium",
        "due_date": "2027-01-05",
        "tag": "DevOps",
    },
    {
        "title": "Write seed fixture script",
        "description": "Provide sample tasks for instant local onboarding and screenshots.",
        "status": "done",
        "priority": "low",
        "due_date": "2026-12-30",
        "tag": "DX",
    },
]


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class TaskStore:
    def __init__(self, db_path: str = DEFAULT_DB_PATH) -> None:
        self.db_path = db_path
        self._init_db()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS tasks (
                    id TEXT PRIMARY KEY,
                    title TEXT NOT NULL,
                    description TEXT NOT NULL DEFAULT '',
                    status TEXT NOT NULL,
                    priority TEXT NOT NULL,
                    due_date TEXT NOT NULL,
                    tag TEXT NOT NULL DEFAULT 'Feature',
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
                """
            )
            count = conn.execute("SELECT COUNT(*) FROM tasks").fetchone()[0]
            if count == 0:
                now = _now_iso()
                for item in SEED_TASKS:
                    conn.execute(
                        """
                        INSERT INTO tasks (id, title, description, status, priority, due_date, tag, created_at, updated_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            str(uuid.uuid4()),
                            item["title"],
                            item["description"],
                            item["status"],
                            item["priority"],
                            item["due_date"],
                            item["tag"],
                            now,
                            now,
                        ),
                    )
            conn.commit()

    def list_tasks(self, status: Optional[str] = None) -> list[Task]:
        with self._connect() as conn:
            if status:
                rows = conn.execute(
                    "SELECT * FROM tasks WHERE status = ? ORDER BY due_date ASC, created_at ASC",
                    (status,),
                ).fetchall()
            else:
                rows = conn.execute(
                    "SELECT * FROM tasks ORDER BY due_date ASC, created_at ASC"
                ).fetchall()
        return [Task(**dict(row)) for row in rows]

    def get_task(self, task_id: str) -> Optional[Task]:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM tasks WHERE id = ?", (task_id,)
            ).fetchone()
        return Task(**dict(row)) if row else None

    def create_task(self, payload: TaskCreate) -> Task:
        task_id = str(uuid.uuid4())
        now = _now_iso()
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO tasks (id, title, description, status, priority, due_date, tag, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    task_id,
                    payload.title.strip(),
                    payload.description.strip(),
                    payload.status.value,
                    payload.priority.value,
                    payload.due_date,
                    payload.tag.strip() or "Feature",
                    now,
                    now,
                ),
            )
            conn.commit()
        return self.get_task(task_id)  # type: ignore[return-value]

    def update_task(self, task_id: str, payload: TaskUpdate) -> Optional[Task]:
        existing = self.get_task(task_id)
        if not existing:
            return None
        updates = payload.model_dump(exclude_unset=True)
        if not updates:
            return existing
        merged = existing.model_dump()
        for k, v in updates.items():
            merged[k] = v.value if hasattr(v, "value") else v
        merged["updated_at"] = _now_iso()
        with self._connect() as conn:
            conn.execute(
                """
                UPDATE tasks
                SET title = ?, description = ?, status = ?, priority = ?, due_date = ?, tag = ?, updated_at = ?
                WHERE id = ?
                """,
                (
                    merged["title"],
                    merged["description"],
                    merged["status"],
                    merged["priority"],
                    merged["due_date"],
                    merged["tag"],
                    merged["updated_at"],
                    task_id,
                ),
            )
            conn.commit()
        return self.get_task(task_id)

    def delete_task(self, task_id: str) -> bool:
        with self._connect() as conn:
            cursor = conn.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
            conn.commit()
        return cursor.rowcount > 0
