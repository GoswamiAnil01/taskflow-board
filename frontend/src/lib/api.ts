import type { Task, TaskCreateInput, TaskStatus } from "@/types/task";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://localhost:8000";

export const DEMO_TASKS: Task[] = [
  {
    id: "demo-1",
    title: "Design OAuth2 login flow",
    description: "Google & GitHub sign-in wireframes and session token contract.",
    status: "in_progress",
    priority: "high",
    due_date: "2027-01-03",
    tag: "Auth",
    created_at: "2026-12-30T00:00:00Z",
    updated_at: "2026-12-30T00:00:00Z",
  },
  {
    id: "demo-2",
    title: "Set up FastAPI OpenAPI schema",
    description: "Document request/response models for frontend TypeScript client.",
    status: "done",
    priority: "high",
    due_date: "2026-12-31",
    tag: "Backend",
    created_at: "2026-12-30T00:00:00Z",
    updated_at: "2026-12-30T00:00:00Z",
  },
  {
    id: "demo-3",
    title: "Build calendar date filter",
    description: "Sync clicking a calendar date cell to highlight matching tasks.",
    status: "backlog",
    priority: "medium",
    due_date: "2027-01-06",
    tag: "Frontend",
    created_at: "2026-12-30T00:00:00Z",
    updated_at: "2026-12-30T00:00:00Z",
  },
  {
    id: "demo-4",
    title: "Review responsive mobile spacing",
    description: "Check horizontal board scrolling and modal padding at 360px.",
    status: "review",
    priority: "medium",
    due_date: "2027-01-04",
    tag: "UI/UX",
    created_at: "2026-12-30T00:00:00Z",
    updated_at: "2026-12-30T00:00:00Z",
  },
];

export async function fetchTasks(): Promise<{ tasks: Task[]; live: boolean }> {
  try {
    const res = await fetch(`${API_BASE}/api/tasks`, { cache: "no-store" });
    if (!res.ok) throw new Error("API error");
    const tasks = (await res.json()) as Task[];
    return { tasks, live: true };
  } catch {
    return { tasks: DEMO_TASKS, live: false };
  }
}

export async function createTask(
  input: TaskCreateInput,
  live: boolean
): Promise<Task> {
  if (!live) {
    const now = new Date().toISOString();
    return {
      ...input,
      id: `local-${crypto.randomUUID()}`,
      created_at: now,
      updated_at: now,
    };
  }
  const res = await fetch(`${API_BASE}/api/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error("Failed to create task");
  return (await res.json()) as Task;
}

export async function moveTask(
  id: string,
  status: TaskStatus,
  live: boolean
): Promise<void> {
  if (!live) return;
  const res = await fetch(`${API_BASE}/api/tasks/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error("Failed to update task");
}

export async function removeTask(id: string, live: boolean): Promise<void> {
  if (!live) return;
  const res = await fetch(`${API_BASE}/api/tasks/${id}`, { method: "DELETE" });
  if (!res.ok && res.status !== 204) throw new Error("Failed to delete task");
}
