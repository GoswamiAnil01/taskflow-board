export type TaskStatus = "backlog" | "in_progress" | "review" | "done";
export type TaskPriority = "low" | "medium" | "high";

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string; // YYYY-MM-DD
  tag: string;
  created_at: string;
  updated_at: string;
}

export interface TaskCreateInput {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string;
  tag: string;
}

export const COLUMNS: { id: TaskStatus; label: string; accent: string }[] = [
  { id: "backlog", label: "Backlog", accent: "#64748b" },
  { id: "in_progress", label: "In Progress", accent: "#22d3ee" },
  { id: "review", label: "Review", accent: "#eab354" },
  { id: "done", label: "Done", accent: "#10b981" },
];
