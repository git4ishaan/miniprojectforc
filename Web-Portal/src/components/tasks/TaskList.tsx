"use client";

import { Card } from "@/components/ui/Card";
import { ListTodo, Clock, CheckCircle2 } from "lucide-react";

export type MockTaskItem = {
    id: string;
    name: string;
    status: "queued" | "completed";
    submittedAt: string;
    eta?: string;
};

const MOCK_TASKS: MockTaskItem[] = [
    {
        id: "sim-7f2a",
        name: "Monte Carlo π estimation",
        status: "queued",
        submittedAt: "2 min ago",
        eta: "~4 min",
    },
    {
        id: "sim-91bc",
        name: "Matrix multiply benchmark",
        status: "queued",
        submittedAt: "8 min ago",
        eta: "~12 min",
    },
    {
        id: "sim-4401",
        name: "Dataset preprocessing (batch)",
        status: "completed",
        submittedAt: "Yesterday",
    },
    {
        id: "sim-33d0",
        name: "Hyperparameter sweep (grid)",
        status: "completed",
        submittedAt: "2 days ago",
    },
];

function StatusPill({ status }: { status: MockTaskItem["status"] }) {
    if (status === "completed") {
        return (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-400">
                <CheckCircle2 size={12} aria-hidden />
                Completed
            </span>
        );
    }
    return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-amber-300/90">
            <Clock size={12} className="text-zinc-400" aria-hidden />
            Queued
        </span>
    );
}

export default function TaskList({ tasks = MOCK_TASKS }: { tasks?: MockTaskItem[] }) {
    const queued = tasks.filter((t) => t.status === "queued");
    const done = tasks.filter((t) => t.status === "completed");

    return (
        <Card className="border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-primary)]">
            <div className="flex flex-col gap-1 border-b border-[var(--border)] p-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 ring-1 ring-white/10">
                        <ListTodo className="text-[var(--coral)]" size={20} />
                    </div>
                    <div>
                        <h2 className="font-[family-name:var(--font-heading)] text-lg font-bold text-white">
                            Task queue (simulation)
                        </h2>
                        <p className="text-sm text-[var(--text-secondary)]">
                            Mock CDCS states: queued (grey / amber) vs completed (green).
                        </p>
                    </div>
                </div>
                <div className="mt-4 flex gap-3 text-xs font-mono text-[var(--text-muted)] sm:mt-0">
                    <span className="rounded-lg border border-white/10 bg-[#0E0F11] px-3 py-1.5">
                        Queued: <span className="text-amber-300/90">{queued.length}</span>
                    </span>
                    <span className="rounded-lg border border-white/10 bg-[#0E0F11] px-3 py-1.5">
                        Done: <span className="text-emerald-400">{done.length}</span>
                    </span>
                </div>
            </div>

            <ul className="divide-y divide-[var(--border)]">
                {tasks.map((task) => (
                    <li
                        key={task.id}
                        className="flex flex-col gap-3 p-5 transition-colors hover:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-between"
                    >
                        <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-xs text-[var(--text-muted)]">{task.id}</span>
                                <StatusPill status={task.status} />
                            </div>
                            <p className="truncate font-medium text-[var(--text-primary)]">{task.name}</p>
                            <p className="text-xs text-[var(--text-secondary)]">
                                Submitted {task.submittedAt}
                                {task.status === "queued" && task.eta ? ` · ETA ${task.eta}` : null}
                            </p>
                        </div>
                        <div
                            className={`h-2 w-full max-w-[140px] shrink-0 rounded-full sm:w-28 ${
                                task.status === "completed"
                                    ? "bg-gradient-to-r from-emerald-600/40 to-emerald-400/60"
                                    : "bg-gradient-to-r from-zinc-600/50 to-amber-400/40"
                            }`}
                            title={task.status === "completed" ? "Completed" : "Waiting in queue"}
                        />
                    </li>
                ))}
            </ul>
        </Card>
    );
}
