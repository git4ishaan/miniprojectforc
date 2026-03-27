"use client";

import { Card } from "@/components/ui/Card";
import { ArrowRight, Layers, Server } from "lucide-react";

type DispatchEvent = {
    id: string;
    taskId: string;
    worker: string;
    phase: "dispatching" | "running" | "acked";
    at: string;
};

const MOCK_EVENTS: DispatchEvent[] = [
    { id: "e1", taskId: "tsk-a91f", worker: "w-01 · lab-gpu-07", phase: "running", at: "just now" },
    { id: "e2", taskId: "tsk-b204", worker: "w-02 · cluster-node-12", phase: "dispatching", at: "12s ago" },
    { id: "e3", taskId: "tsk-c8dd", worker: "w-04 · edge-worker-east", phase: "acked", at: "1m ago" },
];

function PhaseBadge({ phase }: { phase: DispatchEvent["phase"] }) {
    const map = {
        dispatching: "border-amber-500/40 bg-amber-500/10 text-amber-300",
        running: "border-cyan-500/40 bg-cyan-500/10 text-cyan-300",
        acked: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
    } as const;
    return (
        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${map[phase]}`}>
            {phase}
        </span>
    );
}

export default function TaskQueue() {
    return (
        <Card className="border-[var(--border)] bg-[var(--bg-card)]">
            <div className="flex flex-col gap-2 border-b border-[var(--border)] p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 ring-1 ring-white/10">
                        <Layers className="text-[var(--coral)]" size={20} />
                    </div>
                    <div>
                        <h2 className="font-[family-name:var(--font-heading)] text-lg font-bold text-white">
                            Dispatch queue (live view)
                        </h2>
                        <p className="text-sm text-[var(--text-secondary)]">
                            Monitor task hand-off from coordinator to workers (simulation stream).
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-muted)]">
                    <Server size={14} />
                    Coordinator → worker pipeline
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-sm">
                    <thead className="border-b border-[var(--border)] bg-[#0E0F11] text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                        <tr>
                            <th className="px-5 py-3">Event</th>
                            <th className="px-5 py-3">Task</th>
                            <th className="px-5 py-3">Target worker</th>
                            <th className="px-5 py-3">Phase</th>
                            <th className="px-5 py-3">Time</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                        {MOCK_EVENTS.map((row) => (
                            <tr key={row.id} className="hover:bg-white/[0.03]">
                                <td className="px-5 py-4 font-mono text-xs text-[var(--text-muted)]">{row.id}</td>
                                <td className="px-5 py-4 font-mono text-[var(--text-primary)]">{row.taskId}</td>
                                <td className="px-5 py-4 text-[var(--text-secondary)]">
                                    <span className="inline-flex items-center gap-2">
                                        <ArrowRight className="text-[var(--coral)]" size={14} />
                                        {row.worker}
                                    </span>
                                </td>
                                <td className="px-5 py-4">
                                    <PhaseBadge phase={row.phase} />
                                </td>
                                <td className="px-5 py-4 text-[var(--text-muted)]">{row.at}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Card>
    );
}
