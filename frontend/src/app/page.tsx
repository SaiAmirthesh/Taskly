"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authApi } from "@/lib/api";

const TRUSTED_LOGOS = [
  "LinearOps",
  "CloudForge",
  "DevPulse",
  "StackFlow",
  "PixelGrid",
];

const FEATURE_CARDS = [
  {
    title: "Live Kanban Boards",
    description:
      "Organize tasks across To Do, In Progress, In Review, and Completed with instant drag-and-drop updates.",
    badge: "4 Columns · Drag & Drop",
    accent: "text-[#a3e635]",
    bars: [72, 48, 86, 60],
  },
  {
    title: "Sprint & Priority Control",
    description:
      "Filter by High, Medium, or Low priority, search issues in real time, and track upcoming due dates.",
    badge: "Real-Time Filtering",
    accent: "text-emerald-400",
    bars: [54, 82, 65, 90],
  },
  {
    title: "Velocity Analytics",
    description:
      "Monitor completion rates, active workload, and team throughput from a unified engineering workspace.",
    badge: "Live Sync Metrics",
    accent: "text-amber-300",
    bars: [40, 62, 78, 95],
  },
];

const TEAM_ROLES = [
  {
    name: "Sarah Khan",
    role: "Engineering Lead",
    initials: "SK",
    tasks: "14 Tasks",
    sprints: "8 Sprints",
    tags: ["Architecture", "Go API"],
    tone: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  },
  {
    name: "John Miller",
    role: "Product Manager",
    initials: "JM",
    tasks: "19 Tasks",
    sprints: "12 Sprints",
    tags: ["Roadmap", "Specs"],
    tone: "bg-sky-500/20 text-sky-300 border-sky-500/30",
  },
  {
    name: "Sophia Martin",
    role: "Frontend Architect",
    initials: "SM",
    tasks: "11 Tasks",
    sprints: "6 Sprints",
    tags: ["Next.js", "Design UI"],
    tone: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  },
  {
    name: "David Lee",
    role: "Backend & Database",
    initials: "DL",
    tasks: "16 Tasks",
    sprints: "9 Sprints",
    tags: ["PostgreSQL", "sqlc"],
    tone: "bg-lime-500/20 text-lime-300 border-lime-500/30",
  },
  {
    name: "Emily Carter",
    role: "QA Automation",
    initials: "EC",
    tasks: "22 Tasks",
    sprints: "11 Sprints",
    tags: ["E2E Tests", "CI/CD"],
    tone: "bg-rose-500/20 text-rose-300 border-rose-500/30",
  },
  {
    name: "Albert Flores",
    role: "DevOps & Release",
    initials: "AF",
    tasks: "9 Tasks",
    sprints: "7 Sprints",
    tags: ["Docker", "Cloud"],
    tone: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
  },
];

const WORKFLOW_CATEGORIES = [
  { name: "Sprint Planning", count: "18 Templates", dot: "bg-[#a3e635]" },
  { name: "Bug Triage", count: "14 Templates", dot: "bg-rose-400" },
  { name: "Product Roadmap", count: "12 Templates", dot: "bg-sky-400" },
  { name: "API Development", count: "20 Templates", dot: "bg-amber-400" },
  { name: "Design Review", count: "9 Templates", dot: "bg-emerald-400" },
  { name: "Release Checklist", count: "11 Templates", dot: "bg-cyan-400" },
  { name: "QA Testing", count: "16 Templates", dot: "bg-orange-400" },
  { name: "User Research", count: "8 Templates", dot: "bg-teal-400" },
  { name: "DevOps & Infra", count: "13 Templates", dot: "bg-lime-400" },
  { name: "Security Audit", count: "7 Templates", dot: "bg-red-400" },
  { name: "Backlog Grooming", count: "15 Templates", dot: "bg-yellow-400" },
  { name: "Retrospectives", count: "10 Templates", dot: "bg-green-400" },
];

const TESTIMONIALS = [
  {
    quote:
      "Moving our engineering sprints to Taskly cut standup prep in half. Everything from backlog to release is crystal clear.",
    author: "John Carter",
    role: "Engineering Manager",
    rating: "4.9",
  },
  {
    quote:
      "The sharp dark Kanban board and instant status transitions feel effortless. Our developers actually enjoy updating tickets.",
    author: "Maria Gomez",
    role: "Product Lead",
    rating: "4.9",
  },
  {
    quote:
      "Priority filtering and user-scoped workspaces let each squad focus on what ships this week without clutter.",
    author: "David Lee",
    role: "VP of Engineering",
    rating: "5.0",
  },
  {
    quote:
      "Fast Go backend + clean Next.js dashboard means zero lag even with hundreds of sprint tasks across columns.",
    author: "Devon Lane",
    role: "Staff Engineer",
    rating: "4.8",
  },
  {
    quote:
      "Taskly replaced three separate tools for our product, QA, and backend teams in a single afternoon.",
    author: "Marvin McKinney",
    role: "Scrum Master",
    rating: "4.9",
  },
  {
    quote:
      "Simple JWT auth, reliable due dates, and clean priority badges. Exactly what modern project management needs.",
    author: "Savannah Nguyen",
    role: "Startup Founder",
    rating: "5.0",
  },
];

const CHART_BARS = [
  { label: "Jan", height: "38%", tone: "from-zinc-700 to-zinc-600" },
  { label: "Feb", height: "54%", tone: "from-zinc-700 to-zinc-500" },
  { label: "Mar", height: "46%", tone: "from-amber-700/70 to-amber-500/80" },
  { label: "Apr", height: "78%", tone: "from-emerald-700 to-[#a3e635]" },
  { label: "May", height: "52%", tone: "from-zinc-700 to-zinc-500" },
  { label: "Jun", height: "86%", tone: "from-emerald-600 to-[#a3e635]" },
  { label: "Jul", height: "64%", tone: "from-amber-600/80 to-amber-400" },
  { label: "Aug", height: "92%", tone: "from-emerald-500 to-[#bef264]" },
];

export default function LandingPage() {
  const [hasToken, setHasToken] = useState(false);

  useEffect(() => {
    let active = true;
    authApi
      .me()
      .then(() => {
        if (active) setHasToken(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#0c0d0e] text-zinc-100">
      {/* Top Neon Lime Announcement Bar */}
      <div className="bg-[#b6f23e] text-[#09090b] px-4 py-2 text-xs font-medium">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <p className="truncate">
            New Release: Live Kanban Boards, Sprint Velocity &amp; User-Scoped Workspaces
          </p>
          <Link
            href={hasToken ? "/dashboard" : "/register"}
            className="inline-flex items-center gap-1 font-semibold hover:underline shrink-0"
          >
            <span>Discover More</span>
            <span>↗</span>
          </Link>
        </div>
      </div>

      {/* Crisp Floating Navbar */}
      <header className="px-4 pt-5">
        <nav className="mx-auto flex max-w-5xl items-center justify-between rounded-[4px] bg-white px-4 py-2.5 text-zinc-900 shadow-lg">
          <Link href="/" className="flex items-center gap-2 font-bold text-sm tracking-tight">
            <span className="flex h-6 w-6 items-center justify-center rounded-[3px] bg-[#0c0d0e] text-xs font-bold text-[#b6f23e]">
              T
            </span>
            <span>Taskly</span>
          </Link>

          <div className="hidden md:flex items-center gap-6 text-xs font-medium text-zinc-600">
            <a href="#top" className="text-zinc-950 hover:text-zinc-950">
              Home
            </a>
            <a href="#features" className="hover:text-zinc-950">
              Features
            </a>
            <a href="#roles" className="hover:text-zinc-950">
              Teams
            </a>
            <a href="#workflows" className="hover:text-zinc-950">
              Workflows
            </a>
            <a href="#testimonials" className="hover:text-zinc-950">
              Reviews
            </a>
          </div>

          <div className="flex items-center gap-2">
            {hasToken ? (
              <Link
                href="/dashboard"
                className="rounded-[3px] bg-[#b6f23e] px-3.5 py-1.5 text-xs font-semibold text-[#09090b] shadow-[0_0_20px_rgba(182,242,62,0.45)] hover:bg-[#c5f75c] transition"
              >
                Open Board
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-[3px] border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 transition"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="rounded-[3px] bg-[#b6f23e] px-3.5 py-1.5 text-xs font-semibold text-[#09090b] shadow-[0_0_20px_rgba(182,242,62,0.45)] hover:bg-[#c5f75c] transition"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <section id="top" className="px-4 pt-14 pb-12 text-center">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-4xl sm:text-5xl md:text-[56px] font-semibold tracking-tight leading-[1.08]">
            <span className="text-white">Simplify Your</span>
            <br />
            <span className="text-zinc-400">Project</span>{" "}
            <span className="text-zinc-500">Workflow</span>
          </h1>
          <p className="mx-auto mt-4 max-w-md text-xs sm:text-sm leading-relaxed text-zinc-400">
            Boost team velocity and ship milestones effortlessly with our all-in-one
            project management workspace.
          </p>

          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              href={hasToken ? "/dashboard" : "/register"}
              className="rounded-[3px] bg-[#b6f23e] px-5 py-2.5 text-xs font-semibold text-[#09090b] shadow-[0_0_28px_rgba(182,242,62,0.35)] hover:bg-[#c5f75c] transition"
            >
              {hasToken ? "Go to Workspace" : "Start Free Workspace"}
            </Link>
            <Link
              href="/login"
              className="rounded-[3px] border border-[#2a2b2f] bg-[#151618] px-5 py-2.5 text-xs font-medium text-zinc-200 hover:border-[#3e4047] transition"
            >
              Sign In
            </Link>
          </div>
        </div>

        {/* Product Mockup Showcase */}
        <div className="mx-auto mt-12 max-w-5xl rounded-[4px] border border-[#26272b] bg-[#131416] shadow-2xl overflow-hidden text-left">
          {/* Browser Chrome */}
          <div className="flex items-center justify-between border-b border-[#222327] bg-[#18191c] px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
            </div>
            <div className="rounded-[3px] border border-[#292a2f] bg-[#111214] px-8 py-1 font-mono text-[11px] text-zinc-400">
              app.taskly.dev/dashboard
            </div>
            <div className="text-[11px] font-mono text-zinc-500">v1.0</div>
          </div>

          {/* Inner Workspace Mockup */}
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#222327]">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-[3px] bg-[#b6f23e] text-xs font-bold text-[#09090b]">
                  T
                </span>
                <div>
                  <p className="text-xs font-semibold text-white">Taskly</p>
                  <p className="text-[10px] text-zinc-500">Project Management</p>
                </div>
              </div>

              <div className="hidden sm:flex items-center gap-2 rounded-[3px] border border-[#25262a] bg-[#191a1d] p-1 text-[11px]">
                <span className="rounded-[2px] bg-white px-3 py-1 font-semibold text-zinc-900">
                  Board
                </span>
                <span className="px-3 py-1 text-zinc-400">Sprints</span>
                <span className="px-3 py-1 text-zinc-400">Roadmap</span>
                <span className="px-3 py-1 text-zinc-400">Analytics</span>
              </div>

              <span className="rounded-[3px] border border-[#2b2c30] bg-[#1b1c20] px-2.5 py-1 font-mono text-[11px] text-[#a3e635]">
                ● Live Sync
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left Action & Sprint Capacity */}
              <div className="lg:col-span-4 space-y-4">
                <div className="border border-[#242529] bg-[#17181b] rounded-[4px] p-4">
                  <p className="text-lg font-semibold leading-snug text-white">
                    Manage your{" "}
                    <span className="underline decoration-[#b6f23e] decoration-2 underline-offset-4">
                      Engineering
                    </span>{" "}
                    sprints
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-500">
                    Sprint 42 · Active Cycle
                  </p>
                  <div className="mt-4 space-y-2">
                    <Link
                      href={hasToken ? "/dashboard" : "/register"}
                      className="block w-full rounded-[3px] bg-[#b6f23e] py-2 text-center text-xs font-semibold text-[#09090b] hover:bg-[#c5f75c] transition"
                    >
                      + New Task
                    </Link>
                    <Link
                      href="/dashboard"
                      className="block w-full rounded-[3px] border border-[#2a2b30] bg-[#1c1d21] py-2 text-center text-xs font-medium text-zinc-300 hover:text-white transition"
                    >
                      Open Kanban Board
                    </Link>
                  </div>
                </div>

                <div className="border border-[#242529] bg-[#17181b] rounded-[4px] p-4">
                  <div className="flex items-center justify-between text-xs mb-3">
                    <span className="font-medium text-zinc-200">Sprint Progress</span>
                    <span className="font-mono text-[#a3e635]">68%</span>
                  </div>
                  <div className="grid grid-cols-10 gap-1.5">
                    {Array.from({ length: 30 }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-2.5 rounded-[1px] ${
                          idx < 20
                            ? "bg-[#a3e635]"
                            : idx < 24
                              ? "bg-amber-400/70"
                              : "bg-[#26272c]"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Metrics + Chart */}
              <div className="lg:col-span-8 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="border border-[#242529] bg-[#17181b] rounded-[4px] p-3.5">
                    <p className="text-[11px] text-zinc-400">Tasks Shipped</p>
                    <div className="mt-1.5 flex items-baseline gap-2">
                      <span className="text-lg font-semibold text-white">148</span>
                      <span className="rounded-[2px] bg-[#16291a] px-1.5 py-0.5 text-[10px] font-mono text-[#4ade80]">
                        +21%
                      </span>
                    </div>
                  </div>
                  <div className="border border-[#242529] bg-[#17181b] rounded-[4px] p-3.5">
                    <p className="text-[11px] text-zinc-400">Open Issues</p>
                    <div className="mt-1.5 flex items-baseline gap-2">
                      <span className="text-lg font-semibold text-white">34</span>
                      <span className="rounded-[2px] bg-[#2a2212] px-1.5 py-0.5 text-[10px] font-mono text-amber-300">
                        Active
                      </span>
                    </div>
                  </div>
                  <div className="border border-[#242529] bg-[#17181b] rounded-[4px] p-3.5">
                    <p className="text-[11px] text-zinc-400">Velocity</p>
                    <div className="mt-1.5 flex items-baseline gap-2">
                      <span className="text-lg font-semibold text-white">42 pts</span>
                      <span className="rounded-[2px] bg-[#16291a] px-1.5 py-0.5 text-[10px] font-mono text-[#4ade80]">
                        +8%
                      </span>
                    </div>
                  </div>
                  <div className="border border-[#242529] bg-[#17181b] rounded-[4px] p-3.5">
                    <p className="text-[11px] text-zinc-400">Active Leads</p>
                    <div className="mt-1.5 flex items-baseline gap-2">
                      <span className="text-lg font-semibold text-white">12</span>
                      <span className="rounded-[2px] bg-[#16291a] px-1.5 py-0.5 text-[10px] font-mono text-[#a3e635]">
                        Online
                      </span>
                    </div>
                  </div>
                </div>

                {/* Velocity Chart Preview */}
                <div className="border border-[#242529] bg-[#17181b] rounded-[4px] p-4">
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-xs font-semibold text-zinc-200">
                      Sprint Velocity Analytics
                    </p>
                    <span className="font-mono text-[11px] text-[#a3e635]">
                      Avg 38 tasks / sprint
                    </span>
                  </div>
                  <div className="flex items-end justify-between gap-2.5 h-36 pt-4">
                    {CHART_BARS.map((bar) => (
                      <div
                        key={bar.label}
                        className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                      >
                        <div
                          className={`w-full max-w-[36px] rounded-[2px] bg-gradient-to-t ${bar.tone}`}
                          style={{ height: bar.height }}
                        />
                        <span className="font-mono text-[10px] text-zinc-500">
                          {bar.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Trusted By Logos */}
        <div className="mx-auto mt-12 max-w-4xl">
          <p className="text-[11px] text-zinc-500">
            Trusted by fast-moving product and engineering teams worldwide.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-8 sm:gap-12 text-sm font-semibold tracking-wider text-zinc-400">
            {TRUSTED_LOGOS.map((logo) => (
              <span key={logo} className="uppercase opacity-80">
                {logo}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Boost Your Team's Success */}
      <section id="features" className="mx-auto max-w-5xl px-4 py-16">
        <div className="text-center">
          <h2 className="text-2xl sm:text-3xl font-semibold text-white">
            Boost Your <span className="text-zinc-400">Team&apos;s Velocity</span>
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-zinc-400">
            Tools and workflows to keep every project milestone moving smoothly.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
          {FEATURE_CARDS.map((card) => (
            <div
              key={card.title}
              className="border border-[#242529] bg-[#141517] rounded-[4px] p-5 flex flex-col justify-between"
            >
              <div className="border border-[#222327] bg-[#0f1012] rounded-[3px] p-4 mb-5">
                <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500 mb-3">
                  <span className={card.accent}>● {card.badge}</span>
                </div>
                <div className="flex items-end gap-2 h-16">
                  {card.bars.map((val, idx) => (
                    <div
                      key={idx}
                      className="flex-1 rounded-[2px] bg-[#24262b] overflow-hidden h-full flex items-end"
                    >
                      <div
                        className="w-full bg-[#a3e635]/80"
                        style={{ height: `${val}%` }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-white">{card.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                  {card.description}
                </p>
                <Link
                  href="/dashboard"
                  className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#a3e635] hover:underline"
                >
                  <span>Learn More</span>
                  <span>→</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Team Roles Grid */}
      <section id="roles" className="mx-auto max-w-5xl px-4 py-14">
        <div className="text-center">
          <h2 className="text-2xl sm:text-3xl font-semibold text-white">
            Built for <span className="text-zinc-400">Product Squads</span>
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-zinc-400">
            Keep engineering, design, QA, and release owners aligned in one board.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {TEAM_ROLES.map((member) => (
            <div
              key={member.name}
              className="border border-[#242529] bg-[#141517] rounded-[4px] p-4 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-[3px] border text-xs font-bold ${member.tone}`}
                  >
                    {member.initials}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      {member.name}
                    </h3>
                    <p className="text-[11px] text-zinc-400">{member.role}</p>
                  </div>
                </div>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#b6f23e] text-[11px] font-bold text-[#09090b]">
                  ↗
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 border-t border-[#212226] pt-3">
                <span>{member.tasks}</span>
                <span>{member.sprints}</span>
                <div className="flex items-center gap-1">
                  {member.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-[2px] border border-[#2a2b30] bg-[#1b1c20] px-1.5 py-0.5 text-[10px] text-zinc-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Workflow Categories */}
      <section id="workflows" className="mx-auto max-w-5xl px-4 py-14">
        <div className="text-center">
          <h2 className="text-2xl sm:text-3xl font-semibold text-white">
            Workflow <span className="text-zinc-400">Categories</span>
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-zinc-400">
            Structured boards tailored for every stage of software delivery.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {WORKFLOW_CATEGORIES.map((cat) => (
            <Link
              key={cat.name}
              href={hasToken ? "/dashboard" : "/register"}
              className="border border-[#242529] bg-[#141517] hover:border-[#a3e635]/50 rounded-[4px] p-3 flex items-center gap-3 transition"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] bg-[#1c1d21] border border-[#2b2c31]">
                <span className={`h-2.5 w-2.5 rounded-full ${cat.dot}`} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-zinc-100">
                  {cat.name}
                </p>
                <p className="text-[10px] text-zinc-500">{cat.count}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="mx-auto max-w-5xl px-4 py-14">
        <div className="text-center">
          <h2 className="text-2xl sm:text-3xl font-semibold text-white">
            What Engineering <span className="text-zinc-400">Teams Say</span>
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-zinc-400">
            Feedback from product leads and developers shipping daily with Taskly.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {TESTIMONIALS.map((item) => (
            <div
              key={item.author}
              className="border border-[#242529] bg-[#141517] rounded-[4px] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <span className="text-lg font-serif text-[#a3e635]">“</span>
                <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                  {item.quote}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#212226]">
                <div>
                  <p className="text-xs font-semibold text-white">{item.author}</p>
                  <p className="text-[10px] text-zinc-500">{item.role}</p>
                </div>
                <span className="font-mono text-[11px] text-amber-300">
                  ★ {item.rating}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#1e1f23] bg-[#0a0b0c] px-4 py-8 mt-8">
        <div className="mx-auto flex max-w-5xl flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex items-center gap-2 text-zinc-200 font-semibold">
            <span className="flex h-5 w-5 items-center justify-center rounded-[2px] bg-[#b6f23e] text-[10px] font-bold text-[#09090b]">
              T
            </span>
            <span>Taskly</span>
          </div>

          <div className="flex items-center gap-5">
            <a href="#features" className="hover:text-zinc-200">
              Features
            </a>
            <Link href="/login" className="hover:text-zinc-200">
              Login
            </Link>
            <Link href="/register" className="hover:text-zinc-200">
              Register
            </Link>
            <Link href="/dashboard" className="hover:text-zinc-200">
              Kanban Board
            </Link>
          </div>

          <p>MIT License · 2026 Taskly</p>
        </div>
      </footer>
    </div>
  );
}
