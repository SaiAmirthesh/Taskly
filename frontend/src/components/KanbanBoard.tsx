"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { DragEvent, useCallback, useEffect, useMemo, useState } from "react";
import { CreateTaskModal } from "@/components/CreateTaskModal";
import { clearAuthSession, getStoredUser, tasksApi } from "@/lib/api";
import type { Task, TaskPriority, TaskStatus, User } from "@/types/task";

interface ColumnConfig {
  id: TaskStatus;
  label: string;
  dotColor: string;
}

const COLUMNS: ColumnConfig[] = [
  { id: "TODO", label: "To Do", dotColor: "bg-zinc-400" },
  { id: "IN_PROGRESS", label: "In Progress", dotColor: "bg-blue-500" },
  { id: "REVIEW", label: "In Review", dotColor: "bg-amber-400" },
  { id: "DONE", label: "Completed", dotColor: "bg-[#22c55e]" },
];

const PRIORITY_BADGE: Record<TaskPriority, { label: string; className: string }> = {
  HIGH: {
    label: "High",
    className: "bg-[#2c1618] text-[#f87171] border border-[#f87171]/25",
  },
  MEDIUM: {
    label: "Medium",
    className: "bg-[#2a2212] text-[#eab308] border border-[#eab308]/25",
  },
  LOW: {
    label: "Low",
    className: "bg-[#12261a] text-[#4ade80] border border-[#4ade80]/25",
  },
};

function formatCardDate(dueDate: string | null, createdAt: string): string {
  const raw = dueDate || createdAt;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function KanbanBoard({ user }: { user: User | null }) {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "">("");
  const [modalStatus, setModalStatus] = useState<TaskStatus | null>(null);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);

  const displayUser = user ?? getStoredUser();
  const ownerName = displayUser?.name || "You";
  const ownerInitials = getInitials(ownerName);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await tasksApi.list({
        search: search.trim() || undefined,
        priority: priorityFilter,
        limit: 100,
      });
      setTasks(data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }, [search, priorityFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadTasks();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadTasks]);

  const tasksByColumn = useMemo(() => {
    const grouped: Record<TaskStatus, Task[]> = {
      TODO: [],
      IN_PROGRESS: [],
      REVIEW: [],
      DONE: [],
    };
    for (const task of tasks) {
      if (grouped[task.status]) {
        grouped[task.status].push(task);
      }
    }
    return grouped;
  }, [tasks]);

  const completionPct = useMemo(() => {
    if (tasks.length === 0) return 0;
    return Math.round((tasksByColumn.DONE.length / tasks.length) * 100);
  }, [tasks.length, tasksByColumn.DONE.length]);

  function handleDragStart(e: DragEvent<HTMLDivElement>, taskId: string) {
    setDraggedTaskId(taskId);
    e.dataTransfer.setData("text/plain", taskId);
    e.dataTransfer.effectAllowed = "move";
  }

  function handleDragEnd() {
    setDraggedTaskId(null);
    setDragOverCol(null);
  }

  async function moveTask(taskId: string, targetStatus: TaskStatus) {
    const existing = tasks.find((t) => t.id === taskId);
    if (!existing || existing.status === targetStatus) return;

    const previous = tasks;
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: targetStatus } : t))
    );

    try {
      const updated = await tasksApi.updateStatus(taskId, targetStatus);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
    } catch (err) {
      setTasks(previous);
      setError(err instanceof Error ? err.message : "Failed to update task");
    }
  }

  async function handleDrop(e: DragEvent<HTMLElement>, targetStatus: TaskStatus) {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("text/plain") || draggedTaskId;
    setDragOverCol(null);
    setDraggedTaskId(null);
    if (taskId) {
      await moveTask(taskId, targetStatus);
    }
  }

  function handleLogout() {
    clearAuthSession();
    router.replace("/login");
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#111112] text-zinc-100">
      {/* Top Bar */}
      <header className="border-b border-[#222326] bg-[#111112] px-4 sm:px-6 py-3">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4">
          {/* Left: Title + Search */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 bg-[#a3e635]" />
              <span className="text-sm font-semibold tracking-tight text-white">
                Taskly
              </span>
            </div>

            <div className="relative">
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-zinc-500">
                ⌕
              </span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tasks..."
                className="h-8 w-52 sm:w-64 border border-[#27282c] bg-[#18191b] rounded-[3px] pl-7 pr-3 text-xs text-zinc-200 placeholder:text-zinc-500 focus:border-[#a3e635] focus:outline-none"
              />
            </div>
          </div>

          {/* Center: Workspace Metrics */}
          <div className="hidden lg:flex items-center gap-6 text-xs">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                Project
              </p>
              <p className="font-medium text-zinc-200">Taskly Board</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                Total Tasks
              </p>
              <p className="font-medium text-zinc-200">{tasks.length} tasks</p>
            </div>
            <div className="w-36">
              <div className="flex items-center justify-between text-[10px] text-zinc-400 mb-1">
                <span>Completion</span>
                <span className="font-mono text-zinc-200">{completionPct}%</span>
              </div>
              <div className="h-1.5 w-full bg-[#242529] rounded-[1px] overflow-hidden">
                <div
                  className="h-full bg-[#a3e635] transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right: Priority Filter, User, New Task */}
          <div className="flex items-center gap-2.5">
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | "")}
              aria-label="Filter by priority"
              className="h-8 border border-[#27282c] bg-[#18191b] rounded-[3px] px-2.5 text-xs text-zinc-300 focus:border-[#a3e635] focus:outline-none"
            >
              <option value="">All priorities</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>

            <div
              title={ownerName}
              className="hidden sm:flex items-center gap-2 border border-[#27282c] bg-[#18191b] rounded-[3px] px-2.5 h-8"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#233216] text-[10px] font-semibold text-[#a3e635] border border-[#a3e635]/40">
                {ownerInitials}
              </span>
              <span className="text-xs text-zinc-300 max-w-[100px] truncate">
                {ownerName}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="h-8 border border-[#27282c] bg-[#18191b] rounded-[3px] px-2.5 text-xs font-medium text-zinc-300 hover:bg-[#222327] hover:text-white transition cursor-pointer"
            >
              Sign out
            </button>

            <button
              type="button"
              onClick={() => setModalStatus("TODO")}
              className="h-8 rounded-[3px] bg-[#a3e635] px-3.5 text-xs font-semibold text-[#09090b] hover:bg-[#bef264] inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <span className="text-sm leading-none">+</span>
              <span>New task</span>
            </button>
          </div>
        </div>
      </header>

      {error && (
        <div className="mx-4 sm:mx-6 mt-3 flex items-center justify-between border border-red-500/35 bg-red-500/10 rounded-[3px] px-4 py-2 text-xs text-red-300">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-red-200 hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 4-Column Sharp Kanban Grid */}
      <main className="flex-1 mx-auto w-full max-w-[1600px] grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#222326]">
        {COLUMNS.map((column) => {
          const colTasks = tasksByColumn[column.id];
          const isOver = dragOverCol === column.id;

          return (
            <section
              key={column.id}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (dragOverCol !== column.id) setDragOverCol(column.id);
              }}
              onDragLeave={() => {
                if (dragOverCol === column.id) setDragOverCol(null);
              }}
              onDrop={(e) => void handleDrop(e, column.id)}
              className={`flex flex-col p-3.5 sm:p-4 transition-colors ${
                isOver ? "bg-[#171b16]" : "bg-transparent"
              }`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#222326]">
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${column.dotColor}`} />
                  <h2 className="text-xs font-semibold text-zinc-100 tracking-wide">
                    {column.label}
                  </h2>
                  <span className="rounded-[2px] bg-[#1e1f22] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                    {colTasks.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setModalStatus(column.id)}
                  aria-label={`Add task to ${column.label}`}
                  className="rounded-[3px] px-1.5 py-0.5 text-sm text-zinc-400 hover:bg-[#1f2023] hover:text-[#a3e635] transition cursor-pointer"
                >
                  +
                </button>
              </div>

              {/* Cards */}
              <div className="flex flex-1 flex-col gap-2.5 min-h-[220px]">
                {loading ? (
                  <div className="border border-[#262729] bg-[#18191b] rounded-[4px] p-3.5 text-xs text-zinc-500">
                    Loading tasks...
                  </div>
                ) : colTasks.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => setModalStatus(column.id)}
                    className="border border-dashed border-[#27282c] hover:border-[#a3e635]/50 rounded-[4px] px-3 py-6 text-center text-xs text-zinc-500 hover:text-zinc-300 transition cursor-pointer"
                  >
                    + Add task to {column.label}
                  </button>
                ) : (
                  colTasks.map((task) => {
                    const badge = PRIORITY_BADGE[task.priority] ?? PRIORITY_BADGE.MEDIUM;
                    const isDragging = draggedTaskId === task.id;
                    const isDone = task.status === "DONE";
                    const isInProgress = task.status === "IN_PROGRESS";

                    return (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, task.id)}
                        onDragEnd={handleDragEnd}
                        className={`group border bg-[#18191b] rounded-[4px] p-3.5 transition cursor-grab active:cursor-grabbing ${
                          isDragging
                            ? "opacity-50 border-[#a3e635]"
                            : "border-[#262729] hover:border-[#393b40] hover:bg-[#1c1d20]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/dashboard/tasks/${task.id}`}
                            className="text-[13px] font-medium text-zinc-100 group-hover:text-white line-clamp-1 focus:outline-none"
                          >
                            {task.title}
                          </Link>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <Link
                              href={`/dashboard/tasks/${task.id}`}
                              aria-label="Edit task"
                              className="text-xs text-zinc-500 hover:text-zinc-200 px-1"
                            >
                              •••
                            </Link>

                            {isDone ? (
                              <button
                                type="button"
                                onClick={() => void moveTask(task.id, "TODO")}
                                title="Completed (click to reopen)"
                                className="flex h-4 w-4 items-center justify-center rounded-full bg-[#22c55e] text-[10px] font-bold text-[#09090b] cursor-pointer"
                              >
                                ✓
                              </button>
                            ) : isInProgress ? (
                              <button
                                type="button"
                                onClick={() => void moveTask(task.id, "DONE")}
                                title="Mark completed"
                                className="h-4 w-4 rounded-full border-2 border-[#22c55e] hover:bg-[#22c55e]/20 cursor-pointer"
                              />
                            ) : null}
                          </div>
                        </div>

                        <Link
                          href={`/dashboard/tasks/${task.id}`}
                          className="block focus:outline-none"
                        >
                          <p className="mt-1.5 text-xs leading-relaxed text-zinc-400 line-clamp-2 min-h-[2.25rem]">
                            {task.description || "No description provided."}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-[3px] px-2 py-0.5 text-[10px] font-medium ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          </div>

                          <div className="mt-3 pt-2.5 border-t border-[#232427] flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#222428] text-[9px] font-semibold text-zinc-200 border border-[#34363b]">
                                {ownerInitials}
                              </span>
                              <span className="truncate text-[11px] text-zinc-400">
                                {ownerName}
                              </span>
                            </div>

                            <span className="shrink-0 font-mono text-[11px] text-zinc-500">
                              {formatCardDate(task.due_date, task.created_at)}
                            </span>
                          </div>
                        </Link>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </main>

      {/* Bottom Live Status Bar */}
      <footer className="border-t border-[#222326] bg-[#111112] px-4 sm:px-6 py-2 text-[11px] text-zinc-400">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-zinc-200">
              <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
              Live sync active
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 font-mono">
            {COLUMNS.map((column) => (
              <span key={column.id} className="inline-flex items-center gap-1.5">
                <span className={`h-1.5 w-1.5 rounded-full ${column.dotColor}`} />
                <span>
                  {tasksByColumn[column.id].length} {column.label}
                </span>
              </span>
            ))}
          </div>
        </div>
      </footer>

      {modalStatus && (
        <CreateTaskModal
          initialStatus={modalStatus}
          onClose={() => setModalStatus(null)}
          onCreated={(created) => setTasks((prev) => [created, ...prev])}
        />
      )}
    </div>
  );
}
