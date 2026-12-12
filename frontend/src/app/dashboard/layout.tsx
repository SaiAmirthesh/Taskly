"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authApi, clearAuthSession, getStoredToken } from "@/lib/api";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    let active = true;
    authApi
      .me()
      .then(() => {
        if (active) setAuthorized(true);
      })
      .catch(() => {
        clearAuthSession();
        if (active) router.replace("/login");
      });

    return () => {
      active = false;
    };
  }, [router]);

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#09090d] text-zinc-400 text-sm">
        Loading workspace...
      </div>
    );
  }

  return <>{children}</>;
}
