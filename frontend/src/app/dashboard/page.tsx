"use client";

import { useEffect, useState } from "react";
import { KanbanBoard } from "@/components/KanbanBoard";
import { authApi, getStoredUser } from "@/lib/api";
import type { User } from "@/types/task";

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(() => getStoredUser());

  useEffect(() => {
    authApi
      .me()
      .then(setUser)
      .catch(() => {});
  }, []);

  return <KanbanBoard user={user} />;
}
