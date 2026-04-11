"use client";

import { useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";

export default function CoordinatorWorkersPage() {
    const { user } = useUser();

    const coordinator = useQuery(api.coordinators.getByUserId,
        user?.id ? { userId: user.id } : "skip"
    );

    const workers = useQuery(api.workers.listByCoordinator,
        coordinator?.coordinatorId ? { coordinatorId: coordinator.coordinatorId } : "skip"
    );

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-[family-name:var(--font-heading)] font-bold">Worker Management</h1>
                <p className="text-[var(--text-secondary)]">
                    Workers connected to {coordinator?.name ?? "your coordinator"}.
                </p>
            </div>

            {!workers || workers.length === 0 ? (
                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-8 text-center text-[var(--text-secondary)]">
                    No workers connected yet.
                </div>
            ) : (
                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl overflow-hidden">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-[var(--border)] text-[var(--text-secondary)]">
                                <th className="text-left p-4">ID</th>
                                <th className="text-left p-4">Hostname</th>
                                <th className="text-left p-4">IP Address</th>
                                <th className="text-left p-4">Status</th>
                                <th className="text-left p-4">CPU</th>
                                <th className="text-left p-4">Memory</th>
                                <th className="text-left p-4">Current Task</th>
                                <th className="text-left p-4">Last Heartbeat</th>
                            </tr>
                        </thead>
                        <tbody>
                            {workers.map((worker) => (
                                <tr key={worker._id} className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--bg-card-hover)] transition-colors">
                                    <td className="p-4 font-mono">{worker.workerId}</td>
                                    <td className="p-4 font-semibold">{worker.hostname}</td>
                                    <td className="p-4 text-[var(--text-secondary)]">{worker.ipAddress}</td>
                                    <td className="p-4">
                                        <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                                            worker.status === "idle"
                                                ? "bg-green-500/20 text-green-400"
                                                : worker.status === "offline"
                                                ? "bg-red-500/20 text-red-400"
                                                : "bg-yellow-500/20 text-yellow-400"
                                        }`}>
                                            {worker.status}
                                        </span>
                                    </td>
                                    <td className="p-4">{worker.cpuUsagePercent.toFixed(1)}%</td>
                                    <td className="p-4">{worker.memoryUsedMb} MB</td>
                                    <td className="p-4 font-mono text-xs text-[var(--teal)]">
                                        {worker.currentTaskId || "—"}
                                    </td>
                                    <td className="p-4 text-[var(--text-secondary)] text-xs">
                                        {new Date(worker.lastHeartbeat).toLocaleTimeString()}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
