"use client";

import { useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Server, Cpu, Activity, Clock } from "lucide-react";

export default function CoordinatorPage() {
    const { user } = useUser();

    // Get the coordinator record linked to this user
    const coordinator = useQuery(api.coordinators.getByUserId,
        user?.id ? { userId: user.id } : "skip"
    );

    // Get workers for this coordinator
    const workers = useQuery(api.workers.listByCoordinator,
        coordinator?.coordinatorId ? { coordinatorId: coordinator.coordinatorId } : "skip"
    );

    // Get all tasks to filter by workerId
    const allTasks = useQuery(api.tasks.listAll);

    const workerIds = workers?.map((w) => w.workerId) ?? [];
    const myTasks = allTasks?.filter((t) => t.workerId && workerIds.includes(t.workerId)) ?? [];
    const activeTasks = myTasks.filter((t) => t.status === "assigned" || t.status === "executing");
    const completedTasks = myTasks.filter((t) => t.status === "completed");

    const idleWorkers = workers?.filter((w) => w.status === "idle") ?? [];
    const busyWorkers = workers?.filter((w) => w.status === "executing" || w.status === "busy") ?? [];
    const offlineWorkers = workers?.filter((w) => w.status === "offline") ?? [];

    if (!coordinator) {
        return (
            <div className="space-y-6">
                <h1 className="text-3xl font-[family-name:var(--font-heading)] font-bold">Coordinator Dashboard</h1>
                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-8 text-center">
                    <p className="text-[var(--text-secondary)]">
                        No coordinator instance is linked to your account yet. Start a Convex Bridge with your user ID to register.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-[family-name:var(--font-heading)] font-bold">
                    {coordinator.name}
                </h1>
                <div className="flex flex-wrap items-center gap-3 text-sm text-[var(--text-secondary)]">
                    <span>{coordinator.host}:{coordinator.port}</span>
                    <span>&middot;</span>
                    <span className={coordinator.status === "online" ? "text-green-400" : "text-red-400"}>
                        {coordinator.status}
                    </span>
                    <span>&middot;</span>
                    <span className="font-mono text-[10px] bg-white/5 px-2 py-0.5 rounded leading-none">ID: {coordinator.coordinatorId}</span>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                <StatCard
                    icon={<Server size={20} />}
                    label="Total Workers"
                    value={workers?.length ?? 0}
                    color="var(--teal)"
                />
                <StatCard
                    icon={<Cpu size={20} />}
                    label="Idle / Busy / Offline"
                    value={`${idleWorkers.length} / ${busyWorkers.length} / ${offlineWorkers.length}`}
                    color="var(--teal)"
                />
                <StatCard
                    icon={<Activity size={20} />}
                    label="Active Tasks"
                    value={activeTasks.length}
                    color="var(--coral)"
                />
                <StatCard
                    icon={<Clock size={20} />}
                    label="Completed Tasks"
                    value={completedTasks.length}
                    color="var(--text-secondary)"
                />
            </div>

            {/* Worker Cards */}
            <div>
                <h2 className="text-xl font-semibold mb-4">Workers</h2>
                {!workers || workers.length === 0 ? (
                    <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-6 text-center text-[var(--text-secondary)]">
                        No workers connected to this coordinator yet.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {workers.map((worker) => (
                            <div
                                key={worker._id}
                                className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-5 space-y-3 hover:border-[var(--teal)] transition-colors"
                            >
                                <div className="flex items-center justify-between">
                                    <span className="font-mono text-sm font-semibold">{worker.hostname}</span>
                                    <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                                        worker.status === "idle"
                                            ? "bg-green-500/20 text-green-400"
                                            : worker.status === "offline"
                                            ? "bg-red-500/20 text-red-400"
                                            : "bg-yellow-500/20 text-yellow-400"
                                    }`}>
                                        {worker.status}
                                    </span>
                                </div>
                                <div className="text-xs text-[var(--text-secondary)] space-y-1">
                                    <p>IP: {worker.ipAddress}</p>
                                    <p>CPU: {worker.cpuUsagePercent.toFixed(1)}% &middot; RAM: {worker.memoryUsedMb} MB</p>
                                    {worker.currentTaskId && (
                                        <p className="text-[var(--teal)]">Task: {worker.currentTaskId}</p>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Recent Tasks */}
            <div>
                <h2 className="text-xl font-semibold mb-4">Recent Tasks</h2>
                {myTasks.length === 0 ? (
                    <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-6 text-center text-[var(--text-secondary)]">
                        No tasks have been processed by your workers yet.
                    </div>
                ) : (
                    <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl overflow-hidden">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-[var(--border)] text-[var(--text-secondary)]">
                                    <th className="text-left p-4">Task ID</th>
                                    <th className="text-left p-4">Status</th>
                                    <th className="text-left p-4">Worker</th>
                                    <th className="text-left p-4">Execution Time</th>
                                </tr>
                            </thead>
                            <tbody>
                                {myTasks.slice(0, 20).map((task) => (
                                    <tr key={task._id} className="border-b border-[var(--border)] last:border-0">
                                        <td className="p-4 font-mono text-xs">{task.taskId}</td>
                                        <td className="p-4">
                                            <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                                                task.status === "completed"
                                                    ? "bg-green-500/20 text-green-400"
                                                    : task.status === "failed"
                                                    ? "bg-red-500/20 text-red-400"
                                                    : "bg-yellow-500/20 text-yellow-400"
                                            }`}>
                                                {task.status}
                                            </span>
                                        </td>
                                        <td className="p-4 text-[var(--text-secondary)]">{task.workerId ?? "—"}</td>
                                        <td className="p-4 text-[var(--text-secondary)]">
                                            {task.executionTime ? `${(task.executionTime / 1000).toFixed(2)}s` : "—"}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string | number; color: string }) {
    return (
        <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-[var(--text-secondary)]" style={{ color }}>
                {icon}
                <span className="text-xs uppercase tracking-wider">{label}</span>
            </div>
            <p className="text-2xl font-bold">{value}</p>
        </div>
    );
}
