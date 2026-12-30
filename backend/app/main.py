from typing import Optional
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from .models import Task, TaskCreate, TaskStatus, TaskUpdate
from .store import TaskStore


def create_app(db_path: Optional[str] = None) -> FastAPI:
    app = FastAPI(
        title="TaskFlow API",
        version="0.1.0",
        description="REST API powering TaskFlow Kanban boards and calendar views.",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    store = TaskStore(db_path) if db_path else TaskStore()

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok", "service": "taskflow-api"}

    @app.get("/api/tasks", response_model=list[Task])
    def list_tasks(
        status: Optional[TaskStatus] = Query(default=None),
    ) -> list[Task]:
        return store.list_tasks(status.value if status else None)

    @app.get("/api/tasks/{task_id}", response_model=Task)
    def get_task(task_id: str) -> Task:
        task = store.get_task(task_id)
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        return task

    @app.post("/api/tasks", response_model=Task, status_code=201)
    def create_task(payload: TaskCreate) -> Task:
        return store.create_task(payload)

    @app.patch("/api/tasks/{task_id}", response_model=Task)
    def update_task(task_id: str, payload: TaskUpdate) -> Task:
        updated = store.update_task(task_id, payload)
        if not updated:
            raise HTTPException(status_code=404, detail="Task not found")
        return updated

    @app.delete("/api/tasks/{task_id}", status_code=204)
    def delete_task(task_id: str) -> None:
        if not store.delete_task(task_id):
            raise HTTPException(status_code=404, detail="Task not found")

    return app


app = create_app()
