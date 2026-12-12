"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { tasksApi } from "@/lib/api";
import type { Task, TaskPriority, TaskStatus } from "@/types/task";

export default function TaskDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const taskId = params.id;

  const [task, setTask] = useState<Task | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("TODO");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [dueDate, setDueDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!taskId) return;
    let active = true;

    tasksApi
      .get(taskId)
      .then((data) => {
        if (!active) return;
        setTask(data);
        setTitle(data.title);
        setDescription(data.description);
        setStatus(data.status);
        setPriority(data.priority);
        setDueDate(data.due_date ? data.due_date.slice(0, 10) : "");
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load task");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [taskId]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Title is required.");
      return;
    }

    setSaving(true);
    setError(null);
    setSavedNotice(false);

    try {
      const updated = await tasksApi.update(taskId, {
        title: title.trim(),
        description: description.trim(),
        status,
        priority,
        due_date: dueDate ? new Date(`${dueDate}T12:00:00Z`).toISOString() : null,
      });
      setTask(updated);
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update task");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    try {
      await tasksApi.delete(taskId);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete task");
      setDeleting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#111112] text-zinc-100 px-4 py-8">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-[#a3e635] transition"
        >
          ← Back to board
        </Link>

        <div className="mt-4 border border-[#27272a] bg-[#161719] rounded-[4px] p-6 sm:p-7">
          {loading ? (
            <p className="text-sm text-zinc-400">Loading task...</p>
          ) : !task && error ? (
            <div className="border border-red-500/35 bg-red-500/10 rounded-[3px] px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-4 mb-6 pb-4 border-b border-[#242528]">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-zinc-400">
                    Task Details
                  </p>
                  <h1 className="mt-1 text-xl font-semibold text-white">
                    {task?.title}
                  </h1>
                </div>

                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="border border-red-500/35 bg-red-500/10 rounded-[3px] px-3.5 py-2 text-xs font-medium text-red-300 hover:bg-red-500/20 disabled:opacity-50 transition cursor-pointer"
                >
                  {deleting ? "Deleting..." : "Delete Task"}
                </button>
              </div>

              {error && (
                <div className="mb-4 border border-red-500/35 bg-red-500/10 rounded-[3px] px-3.5 py-2.5 text-sm text-red-300">
                  {error}
                </div>
              )}

              {savedNotice && (
                <div className="mb-4 border border-[#22c55e]/35 bg-[#22c55e]/10 rounded-[3px] px-3.5 py-2.5 text-sm text-[#4ade80]">
                  Task updated successfully.
                </div>
              )}

              <form onSubmit={handleSave} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={255}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full border border-[#2a2b2f] bg-[#111112] rounded-[3px] px-3.5 py-2.5 text-sm text-white focus:border-[#a3e635] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full border border-[#2a2b2f] bg-[#111112] rounded-[3px] px-3.5 py-2.5 text-sm text-white focus:border-[#a3e635] focus:outline-none resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Status
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as TaskStatus)}
                      className="w-full border border-[#2a2b2f] bg-[#111112] rounded-[3px] px-3 py-2.5 text-sm text-white focus:border-[#a3e635] focus:outline-none"
                    >
                      <option value="TODO">To Do</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="REVIEW">In Review</option>
                      <option value="DONE">Completed</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Priority
                    </label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as TaskPriority)}
                      className="w-full border border-[#2a2b2f] bg-[#111112] rounded-[3px] px-3 py-2.5 text-sm text-white focus:border-[#a3e635] focus:outline-none"
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Due Date
                    </label>
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full border border-[#2a2b2f] bg-[#111112] rounded-[3px] px-3 py-2.5 text-sm text-white focus:border-[#a3e635] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <Link
                    href="/dashboard"
                    className="border border-[#2a2b2f] rounded-[3px] px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-[#222327] transition"
                  >
                    Cancel
                  </Link>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-[3px] bg-[#a3e635] px-4 py-2 text-xs font-semibold text-[#09090b] hover:bg-[#bef264] disabled:opacity-50 transition cursor-pointer"
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
