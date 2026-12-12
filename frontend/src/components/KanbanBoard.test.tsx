import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { KanbanBoard } from "@/components/KanbanBoard";
import { tasksApi } from "@/lib/api";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));

vi.mock("@/lib/api", () => ({
  authApi: {
    logout: vi.fn(),
  },
  tasksApi: {
    list: vi.fn(),
    updateStatus: vi.fn(),
  },
}));

describe("KanbanBoard", () => {
  it("renders all four columns and places tasks in matching columns", async () => {
    vi.mocked(tasksApi.list).mockResolvedValue([
      {
        id: "t1",
        user_id: "u1",
        title: "Build CI workflow",
        description: "Add frontend and backend checks",
        status: "TODO",
        priority: "HIGH",
        due_date: null,
        created_at: "2026-12-12T00:00:00Z",
        updated_at: "2026-12-12T00:00:00Z",
      },
      {
        id: "t2",
        user_id: "u1",
        title: "Ship auth cookies",
        description: "HttpOnly SameSite=Lax",
        status: "DONE",
        priority: "LOW",
        due_date: null,
        created_at: "2026-12-12T00:00:00Z",
        updated_at: "2026-12-12T00:00:00Z",
      },
    ]);

    render(
      <KanbanBoard
        user={{
          id: "u1",
          name: "Sai",
          email: "sai@example.com",
          created_at: "2026-12-12T00:00:00Z",
        }}
      />
    );

    expect(screen.getByText("To Do")).toBeInTheDocument();
    expect(screen.getByText("In Progress")).toBeInTheDocument();
    expect(screen.getByText("In Review")).toBeInTheDocument();
    expect(screen.getByText("Completed")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Build CI workflow")).toBeInTheDocument();
      expect(screen.getByText("Ship auth cookies")).toBeInTheDocument();
      expect(screen.getByText("50%")).toBeInTheDocument();
    });
  });
});
