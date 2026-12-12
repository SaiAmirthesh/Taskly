"use client";

import { FormEvent, useState } from "react";
import { tasksApi } from "@/lib/api";
import type { Task, TaskPriority, TaskStatus } from "@/types/task";

interface CreateTaskModalProps {
  initialStatus: TaskStatus;
  onClose: () => void;
  onCreated: (task: Task) => void;
}

export function CreateTaskModal({
  initialStatus,
  onClose,
  onCreated,
}: CreateTaskModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>(initialStatus);
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [dueDate, setDueDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Title is required.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const created = await tasksApi.create({
        title: title.trim(),
        description: description.trim(),
        status,
        priority,
        due_date: dueDate ? new Date(`${dueDate}T12:00:00Z`).toISOString() : null,
      });
      onCreated(created);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create task");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md border border-[#2c2d31] bg-[#161719] rounded-[4px] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#252629]">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-zinc-400">
              New Task
            </p>
            <h2 className="text-base font-semibold text-white">Create task</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[3px] p-1.5 text-zinc-400 hover:bg-[#222327] hover:text-zinc-100 transition cursor-pointer"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="mb-4 border border-red-500/35 bg-red-500/10 rounded-[3px] px-3.5 py-2.5 text-sm text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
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
              placeholder="e.g. Set up analytics"
              className="w-full border border-[#2a2b2f] bg-[#111112] rounded-[3px] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#a3e635] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add details or acceptance criteria..."
              className="w-full border border-[#2a2b2f] bg-[#111112] rounded-[3px] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#a3e635] focus:outline-none resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full border border-[#2a2b2f] bg-[#111112] rounded-[3px] px-3 py-2 text-sm text-white focus:border-[#a3e635] focus:outline-none"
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
                className="w-full border border-[#2a2b2f] bg-[#111112] rounded-[3px] px-3 py-2 text-sm text-white focus:border-[#a3e635] focus:outline-none"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Due Date
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full border border-[#2a2b2f] bg-[#111112] rounded-[3px] px-3 py-2 text-sm text-white focus:border-[#a3e635] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="border border-[#2a2b2f] rounded-[3px] px-3.5 py-2 text-xs font-medium text-zinc-300 hover:bg-[#222327] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-[3px] bg-[#a3e635] px-4 py-2 text-xs font-semibold text-[#09090b] hover:bg-[#bef264] disabled:opacity-50 transition cursor-pointer"
            >
              {submitting ? "Creating..." : "+ Create task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
