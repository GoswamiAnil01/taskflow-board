"use client";

import { useEffect, useMemo, useState } from "react";
import { createTask, fetchTasks, moveTask, removeTask } from "@/lib/api";
import {
  COLUMNS,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from "@/types/task";

const PRIORITY_STYLE: Record<TaskPriority, string> = {
  high: "text-rose-400 bg-rose-400/10 border-rose-400/20",
  medium: "text-amber-300 bg-amber-300/10 border-amber-300/20",
  low: "text-emerald-300 bg-emerald-300/10 border-emerald-300/20",
};

function getMonthCells(year: number, monthIndex: number) {
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: Array<{ day: number; iso: string } | null> = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(monthIndex + 1).padStart(2, "0");
    const dd = String(d).padStart(2, "0");
    cells.push({ day: d, iso: `${year}-${mm}-${dd}` });
  }
  return cells;
}

export default function TaskFlowPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"board" | "calendar">("board");
  const [modalOpen, setModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TaskPriority>("all");

  // Calendar view month defaults to January 2027 to showcase seeded tasks
  const [monthCursor, setMonthCursor] = useState({ year: 2027, month: 0 });

  // New task form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("backlog");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueDate, setDueDate] = useState("2027-01-08");
  const [tag, setTag] = useState("Feature");

  useEffect(() => {
    let active = true;
    fetchTasks().then((res) => {
      if (!active) return;
      setTasks(res.tasks);
      setLive(res.live);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const monthCells = useMemo(
    () => getMonthCells(monthCursor.year, monthCursor.month),
    [monthCursor]
  );

  const monthLabel = new Date(
    monthCursor.year,
    monthCursor.month,
    1
  ).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const created = await createTask(
      {
        title: title.trim(),
        description: description.trim(),
        status,
        priority,
        due_date: dueDate,
        tag: tag.trim() || "Feature",
      },
      live
    );
    setTasks((prev) => [...prev, created]);
    setTitle("");
    setDescription("");
    setModalOpen(false);
  };

  const handleMove = async (id: string, nextStatus: TaskStatus) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: nextStatus } : t))
    );
    await moveTask(id, nextStatus, live);
  };

  const handleDelete = async (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    await removeTask(id, live);
  };

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (priorityFilter !== "all" && t.priority !== priorityFilter) {
        return false;
      }
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.tag.toLowerCase().includes(q)
      );
    });
  }, [tasks, searchQuery, priorityFilter]);

  const doneCount = tasks.filter((t) => t.status === "done").length;

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border)] pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#22d3ee]" />
            <h1 className="text-2xl font-semibold tracking-tight">TaskFlow</h1>
            <span className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-xs font-mono text-[var(--muted)]">
              {live ? "FastAPI Live" : "Local Demo Mode"}
            </span>
          </div>
          <p className="text-sm text-[var(--muted)]">
            {tasks.length} tasks · {doneCount} completed
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setView("board")}
              className={`rounded-lg px-3 py-1.5 transition-colors ${
                view === "board"
                  ? "bg-white text-[#0b0e12]"
                  : "text-[var(--muted)] hover:text-white"
              }`}
            >
              Board
            </button>
            <button
              type="button"
              onClick={() => setView("calendar")}
              className={`rounded-lg px-3 py-1.5 transition-colors ${
                view === "calendar"
                  ? "bg-white text-[#0b0e12]"
                  : "text-[var(--muted)] hover:text-white"
              }`}
            >
              Calendar
            </button>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="rounded-xl bg-[#22d3ee] px-4 py-2 text-xs font-semibold text-[#061419] hover:brightness-105 transition"
          >
            + New Task
          </button>
        </div>
      </header>

      {/* Search & Priority Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search tasks by title, description, or tag..."
          aria-label="Search tasks"
          className="w-full sm:max-w-sm rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs text-white placeholder:text-[var(--muted)] focus:outline-none focus:border-[#22d3ee]"
        />
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(["all", "high", "medium", "low"] as const).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setPriorityFilter(level)}
              className={`rounded-lg border px-2.5 py-1 capitalize transition-colors ${
                priorityFilter === level
                  ? "border-[#22d3ee] bg-[#22d3ee]/15 text-[#22d3ee]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-white"
              }`}
            >
              {level === "all" ? "All priorities" : level}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-sm text-[var(--muted)]">
          Loading tasks…
        </div>
      ) : view === "board" ? (
        /* Kanban Board View */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.id);
            return (
              <section
                key={col.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-3 min-h-[260px]"
              >
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: col.accent }}
                    />
                    {col.label}
                  </div>
                  <span className="font-mono text-xs text-[var(--muted)]">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {colTasks.map((task) => {
                    const colIdx = COLUMNS.findIndex((c) => c.id === task.status);
                    const prevCol = colIdx > 0 ? COLUMNS[colIdx - 1] : null;
                    const nextCol =
                      colIdx < COLUMNS.length - 1 ? COLUMNS[colIdx + 1] : null;
                    return (
                      <article
                        key={task.id}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span
                            className={`rounded-md border px-2 py-0.5 capitalize ${
                              PRIORITY_STYLE[task.priority]
                            }`}
                          >
                            {task.priority}
                          </span>
                          <span className="font-mono text-[var(--muted)]">
                            {task.due_date}
                          </span>
                        </div>
                        <h2 className="text-sm font-semibold leading-snug">
                          {task.title}
                        </h2>
                        {task.description && (
                          <p className="text-xs leading-relaxed text-[var(--muted)]">
                            {task.description}
                          </p>
                        )}
                        <div className="flex items-center justify-between pt-2 border-t border-[var(--border)] text-xs">
                          <span className="rounded-md bg-white/5 px-2 py-0.5 text-[var(--muted)]">
                            {task.tag}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {prevCol && (
                              <button
                                type="button"
                                onClick={() => handleMove(task.id, prevCol.id)}
                                title={`Move to ${prevCol.label}`}
                                className="rounded-md border border-[var(--border)] px-1.5 py-0.5 text-[var(--muted)] hover:text-white"
                              >
                                ←
                              </button>
                            )}
                            {nextCol && (
                              <button
                                type="button"
                                onClick={() => handleMove(task.id, nextCol.id)}
                                title={`Move to ${nextCol.label}`}
                                className="rounded-md border border-[var(--border)] px-1.5 py-0.5 text-[var(--muted)] hover:text-white"
                              >
                                →
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDelete(task.id)}
                              title="Delete task"
                              className="rounded-md border border-[var(--border)] px-1.5 py-0.5 text-rose-400 hover:bg-rose-400/10"
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                  {colTasks.length === 0 && (
                    <p className="rounded-xl border border-dashed border-[var(--border)] px-3 py-6 text-center text-xs text-[var(--muted)]">
                      No tasks here
                    </p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        /* Calendar View */
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">{monthLabel}</h2>
            <div className="flex gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  setMonthCursor((c) =>
                    c.month === 0
                      ? { year: c.year - 1, month: 11 }
                      : { year: c.year, month: c.month - 1 }
                  )
                }
                className="rounded-lg border border-[var(--border)] px-3 py-1.5 hover:bg-white/5"
              >
                Prev
              </button>
              <button
                type="button"
                onClick={() =>
                  setMonthCursor((c) =>
                    c.month === 11
                      ? { year: c.year + 1, month: 0 }
                      : { year: c.year, month: c.month + 1 }
                  )
                }
                className="rounded-lg border border-[var(--border)] px-3 py-1.5 hover:bg-white/5"
              >
                Next
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-medium text-[var(--muted)]">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
            {monthCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="hidden sm:block" />;
              }
              const dayTasks = filteredTasks.filter((t) => t.due_date === cell.iso);
              return (
                <div
                  key={cell.iso}
                  className="min-h-[88px] rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-2 space-y-1.5"
                >
                  <div className="font-mono text-xs text-[var(--muted)]">
                    {cell.day}
                  </div>
                  {dayTasks.map((t) => (
                    <div
                      key={t.id}
                      className="truncate rounded-md bg-[#22d3ee]/15 px-1.5 py-0.5 text-xs text-[#22d3ee]"
                      title={t.title}
                    >
                      {t.title}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Create Task Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleAdd}
            className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Create Task</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-sm text-[var(--muted)] hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[var(--muted)]">Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Add JWT refresh endpoint"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:border-[#22d3ee]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[var(--muted)]">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short scope or acceptance notes..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:border-[#22d3ee]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-[var(--muted)]">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TaskStatus)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                >
                  {COLUMNS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[var(--muted)]">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-[var(--muted)]">Due Date</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[var(--muted)]">Tag</label>
                <input
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  placeholder="Backend"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#22d3ee] px-4 py-2 text-xs font-semibold text-[#061419]"
              >
                Save Task
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
