import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, authApi, tasksApi } from "@/lib/api";

describe("API client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends credentials: include on auth requests", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ user: { id: "u1", name: "Sai", email: "sai@example.com", created_at: "2026-12-12T00:00:00Z" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    await authApi.login({ email: "sai@example.com", password: "password123" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://localhost:8080/api/v1/auth/login");
    expect(init.credentials).toBe("include");
    expect(init.method).toBe("POST");
  });

  it("builds task list query params and handles 204 delete", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify([]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    await tasksApi.list({ status: "TODO", priority: "HIGH", search: "auth", page: 2, limit: 10 });
    expect(fetchMock.mock.calls[0][0]).toBe(
      "http://localhost:8080/api/v1/tasks?status=TODO&priority=HIGH&search=auth&page=2&limit=10"
    );

    await expect(tasksApi.delete("task-123")).resolves.toBeUndefined();
    expect(fetchMock.mock.calls[1][0]).toBe("http://localhost:8080/api/v1/tasks/task-123");
    expect(fetchMock.mock.calls[1][1].method).toBe("DELETE");
  });

  it("throws ApiError with backend message on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "invalid email or password" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        })
      )
    );

    await expect(
      authApi.login({ email: "sai@example.com", password: "bad" })
    ).rejects.toEqual(expect.objectContaining<Partial<ApiError>>({
      message: "invalid email or password",
      status: 401,
    }));
  });
});
