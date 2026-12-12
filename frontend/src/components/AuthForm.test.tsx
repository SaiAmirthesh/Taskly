import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthForm } from "@/components/AuthForm";
import { authApi } from "@/lib/api";

const replaceMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock }),
}));

vi.mock("next/image", () => ({
  default: ({
    fill: _fill,
    priority: _priority,
    ...props
  }: React.ImgHTMLAttributes<HTMLImageElement> & {
    fill?: boolean;
    priority?: boolean;
  }) => {
    void _fill;
    void _priority;
    return React.createElement("img", { ...props, alt: props.alt ?? "" });
  },
}));

vi.mock("@/lib/api", () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
  },
}));

describe("AuthForm", () => {
  beforeEach(() => {
    replaceMock.mockReset();
  });

  it("submits login credentials and redirects to /dashboard", async () => {
    vi.mocked(authApi.login).mockResolvedValue({
      user: { id: "u1", name: "Sai", email: "sai@example.com", created_at: "2026-12-12T00:00:00Z" },
    });

    render(<AuthForm mode="login" />);

    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "sai@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("••••••••"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(authApi.login).toHaveBeenCalledWith({
        email: "sai@example.com",
        password: "password123",
      });
      expect(replaceMock).toHaveBeenCalledWith("/dashboard");
    });
  });

  it("renders register error message when registration fails", async () => {
    vi.mocked(authApi.register).mockRejectedValue(new Error("email is already registered"));

    render(<AuthForm mode="register" />);

    fireEvent.change(screen.getByPlaceholderText("Sai"), {
      target: { value: "Sai" },
    });
    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "sai@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("At least 8 characters"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByText("email is already registered")).toBeInTheDocument();
  });
});
