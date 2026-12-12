"use client";

import { useEffect, useState } from "react";
import { KanbanBoard } from "@/components/KanbanBoard";
import { authApi } from "@/lib/api";
import type { User } from "@/types/task";

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    let active = true;
    authApi
      .me()
      .then((profile) => {
        if (active) setUser(profile);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return <KanbanBoard user={user} />;
}
