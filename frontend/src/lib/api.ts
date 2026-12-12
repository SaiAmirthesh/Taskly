import type {
  AuthResponse,
  CreateTaskPayload,
  Task,
  TaskFilters,
  TaskStatus,
  UpdateTaskPayload,
  User,
} from "@/types/task";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") || "http://localhost:8080";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);

  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers,
  });

  if (res.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }

  if (!res.ok) {
    const errMsg =
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : `Request failed (${res.status})`;
    throw new ApiError(errMsg, res.status);
  }

  return data as T;
}

export const authApi = {
  register(payload: { name: string; email: string; password: string }) {
    return request<AuthResponse>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  login(payload: { email: string; password: string }) {
    return request<AuthResponse>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  logout() {
    return request<{ message: string }>("/api/v1/auth/logout", {
      method: "POST",
    });
  },
  me() {
    return request<User>("/api/v1/auth/me");
  },
};

export const tasksApi = {
  list(filters: TaskFilters = {}) {
    const params = new URLSearchParams();
    if (filters.status) params.set("status", filters.status);
    if (filters.priority) params.set("priority", filters.priority);
    if (filters.search) params.set("search", filters.search);
    if (filters.sort_by) params.set("sort_by", filters.sort_by);
    params.set("page", String(filters.page ?? 1));
    params.set("limit", String(filters.limit ?? 100));

    const qs = params.toString();
    return request<Task[]>(`/api/v1/tasks${qs ? `?${qs}` : ""}`);
  },
  get(id: string) {
    return request<Task>(`/api/v1/tasks/${id}`);
  },
  create(payload: CreateTaskPayload) {
    return request<Task>("/api/v1/tasks", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  update(id: string, payload: UpdateTaskPayload) {
    return request<Task>(`/api/v1/tasks/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  updateStatus(id: string, status: TaskStatus) {
    return request<Task>(`/api/v1/tasks/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  },
  delete(id: string) {
    return request<void>(`/api/v1/tasks/${id}`, {
      method: "DELETE",
    });
  },
};
