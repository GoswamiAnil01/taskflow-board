from pathlib import Path
from fastapi.testclient import TestClient

from app.main import create_app


def make_client(tmp_path: Path) -> TestClient:
    db_file = tmp_path / "test_taskflow.db"
    return TestClient(create_app(str(db_file)))


def test_health(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_seed_and_crud_lifecycle(tmp_path: Path) -> None:
    client = make_client(tmp_path)

    # Seeded tasks exist
    initial = client.get("/api/tasks")
    assert initial.status_code == 200
    assert len(initial.json()) >= 4

    # Create
    created_res = client.post(
        "/api/tasks",
        json={
            "title": "Ship Docker Compose config",
            "description": "One-command startup for frontend and backend.",
            "status": "backlog",
            "priority": "high",
            "due_date": "2027-01-10",
            "tag": "DevOps",
        },
    )
    assert created_res.status_code == 201
    created = created_res.json()
    task_id = created["id"]
    assert created["status"] == "backlog"

    # Update status
    patch_res = client.patch(
        f"/api/tasks/{task_id}",
        json={"status": "done"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "done"

    # Filter by status
    filtered = client.get("/api/tasks?status=done")
    assert filtered.status_code == 200
    assert any(t["id"] == task_id for t in filtered.json())

    # Delete
    del_res = client.delete(f"/api/tasks/{task_id}")
    assert del_res.status_code == 204

    # 404 after delete
    missing = client.get(f"/api/tasks/{task_id}")
    assert missing.status_code == 404


def test_validation_and_not_found_edges(tmp_path: Path) -> None:
    client = make_client(tmp_path)

    # Empty title fails Pydantic validation
    bad = client.post(
        "/api/tasks",
        json={"title": "", "due_date": "2027-01-10"},
    )
    assert bad.status_code == 422

    # Unknown ID returns 404 for patch and delete
    assert client.patch("/api/tasks/nonexistent", json={"status": "done"}).status_code == 404
    assert client.delete("/api/tasks/nonexistent").status_code == 404
