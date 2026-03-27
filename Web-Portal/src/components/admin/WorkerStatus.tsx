"use client";

import { Card } from "@/components/ui/Card";
import { Cpu, Activity, PauseCircle } from "lucide-react";

type WorkerRow = {
    id: string;
    host: string;
    state: "active" | "idle";
    load: string;
};

const MOCK_WORKERS: WorkerRow[] = [
    { id: "w-01", host: "lab-gpu-07.cs.campus", state: "active", load: "GPU 62%" },
    { id: "w-02", host: "cluster-node-12", state: "active", load: "CPU 41%" },
    { id: "w-03", host: "teaching-lab-04", state: "idle", load: "—" },
    { id: "w-04", host: "edge-worker-east", state: "idle", load: "—" },
];

export default function WorkerStatus() {
    const active = MOCK_WORKERS.filter((w) => w.state === "active");
    const idle = MOCK_WORKERS.filter((w) => w.state === "idle");

    return (
        <Card className="border-[var(--border)] bg-[var(--bg-card)]">
            <div className="border-b border-[var(--border)] p-5">
                <div className="flex items-center gap-2 text-white">
                    <Cpu className="text-[var(--teal)]" size={20} />
                    <h2 className="font-[family-name:var(--font-heading)] text-lg font-bold">Worker status</h2>
                </div>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    Boilerplate view of active vs idle workers (simulation data).
                </p>
            </div>

            <div className="grid gap-4 p-5 sm:grid-cols-2">
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4">
                    <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-emerald-400">
                        <Activity size={16} />
                        Active ({active.length})
                    </div>
                    <ul className="space-y-2 text-sm">
                        {active.map((w) => (
                            <li
                                key={w.id}
                                className="flex items-center justify-between rounded-lg border border-white/5 bg-[#0E0F11] px-3 py-2 font-mono text-xs text-[var(--text-primary)]"
                            >
                                <span className="truncate">{w.host}</span>
                                <span className="shrink-0 text-[var(--text-secondary)]">{w.load}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="rounded-xl border border-zinc-500/25 bg-zinc-500/5 p-4">
                    <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-zinc-300">
                        <PauseCircle size={16} />
                        Idle ({idle.length})
                    </div>
                    <ul className="space-y-2 text-sm">
                        {idle.map((w) => (
                            <li
                                key={w.id}
                                className="flex items-center justify-between rounded-lg border border-white/5 bg-[#0E0F11] px-3 py-2 font-mono text-xs text-[var(--text-secondary)]"
                            >
                                <span className="truncate">{w.host}</span>
                                <span className="shrink-0 text-zinc-500">standby</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </Card>
    );
}
