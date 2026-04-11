"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Server, Wifi, WifiOff, Users, Shield } from "lucide-react";

export default function AdminCoordinatorsPage() {
    const coordinators = useQuery(api.coordinators.list);
    const allWorkers = useQuery(api.workers.list);
    const users = useQuery(api.users.list);
    const assignUser = useMutation(api.coordinators.assignUserId);

    const handleAssignUser = async (coordinatorId: string, userId: string) => {
        try {
            await assignUser({ coordinatorId, userId });
        } catch (err) {
            console.error("Failed to assign user:", err);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-[family-name:var(--font-heading)] font-bold">Coordinators</h1>
                <p className="text-[var(--text-secondary)]">Manage lab coordinators and their connected workers.</p>
            </div>

            {!coordinators || coordinators.length === 0 ? (
                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-8 text-center text-[var(--text-secondary)]">
                    No coordinators registered yet. Start a Convex Bridge instance to register one.
                </div>
            ) : (
                <div className="space-y-6">
                    {coordinators.map((coord) => {
                        const coordWorkers = allWorkers?.filter((w) => w.coordinatorId === coord.coordinatorId) ?? [];
                        const idleCount = coordWorkers.filter((w) => w.status === "idle").length;
                        const busyCount = coordWorkers.filter((w) => w.status === "executing" || w.status === "busy").length;
                        const offlineCount = coordWorkers.filter((w) => w.status === "offline").length;

                        // Find the assigned user object
                        const assignedUser = users?.find(u => u.userId === coord.userId);

                        return (
                            <div key={coord._id} className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl overflow-hidden">
                                {/* Coordinator Header */}
                                <div className="p-6 border-b border-[var(--border)] flex flex-col md:flex-row md:items-center justify-between gap-4">
                                    <div className="flex items-center gap-4">
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${coord.status === "online"
                                                ? "bg-green-500/20 text-green-400"
                                                : "bg-red-500/20 text-red-400"
                                            }`}>
                                            {coord.status === "online" ? <Wifi size={20} /> : <WifiOff size={20} />}
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-semibold">{coord.name}</h3>
                                            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                                                <span className="font-mono">{coord.coordinatorId}</span>
                                                <span>&middot;</span>
                                                <span>{coord.host}:{coord.port}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-6">
                                        {/* User Assignment Dropdown */}
                                        <div className="flex items-center gap-2 bg-[#0E0F11] border border-[var(--border)] rounded-xl px-3 py-1.5">
                                            <Shield size={14} className="text-[var(--teal)]" />
                                            <select
                                                value={coord.userId || ""}
                                                onChange={(e) => handleAssignUser(coord.coordinatorId, e.target.value)}
                                                className="bg-transparent text-xs font-semibold focus:outline-none cursor-pointer text-[var(--text-primary)]"
                                            >
                                                <option value="">Unassigned</option>
                                                {users?.filter(u => u.role === "coordinator" || u.role === "admin").map(u => (
                                                    <option key={u._id} value={u.userId}>{u.name} ({u.email})</option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="hidden lg:flex items-center gap-3 text-sm">
                                            <div className="flex items-center gap-1">
                                                <Users size={14} className="text-[var(--text-secondary)]" />
                                                <span>{coordWorkers.length}</span>
                                            </div>
                                            <div className="flex gap-2 text-[10px] font-bold uppercase tracking-wider">
                                                <span className="text-green-400">{idleCount} I</span>
                                                <span className="text-yellow-400">{busyCount} B</span>
                                                <span className="text-red-400">{offlineCount} O</span>
                                            </div>
                                        </div>

                                        <div className="text-[10px] text-[var(--text-secondary)] text-right items-end flex flex-col">
                                            <span>LAST HB</span>
                                            <span className="font-mono">{new Date(coord.lastHeartbeat).toLocaleTimeString()}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Workers Table */}
                                {coordWorkers.length > 0 && (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead className="bg-[#0E0F11]/50 text-[var(--text-secondary)] text-[10px] uppercase tracking-widest font-bold">
                                                <tr className="border-b border-[var(--border)]">
                                                    <th className="text-left p-4">ID</th>
                                                    <th className="text-left p-4">Hostname</th>
                                                    <th className="text-left p-4">Status</th>
                                                    <th className="text-left p-4">Resources</th>
                                                    <th className="text-left p-4">Current Task</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {coordWorkers.map((worker) => (
                                                    <tr key={worker._id} className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--bg-card-hover)] transition-colors">
                                                        <td className="p-4 font-mono text-xs">{worker.workerId}</td>
                                                        <td className="p-4">
                                                            <div className="flex flex-col">
                                                                <span className="font-medium">{worker.hostname}</span>
                                                                <span className="text-[10px] text-[var(--text-secondary)]">{worker.ipAddress}</span>
                                                            </div>
                                                        </td>
                                                        <td className="p-4">
                                                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-tighter ${worker.status === "idle"
                                                                    ? "bg-green-500/10 text-green-400 border border-green-500/20"
                                                                    : worker.status === "offline"
                                                                        ? "bg-red-500/10 text-red-400 border border-red-500/20"
                                                                        : "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20"
                                                                }`}>
                                                                {worker.status}
                                                            </span>
                                                        </td>
                                                        <td className="p-4">
                                                            <div className="flex gap-4 text-xs font-mono">
                                                                <span className="text-blue-400">{worker.cpuUsagePercent.toFixed(1)}%</span>
                                                                <span className="text-purple-400">{worker.memoryUsedMb}MB</span>
                                                            </div>
                                                        </td>
                                                        <td className="p-4 font-mono text-[10px] text-[var(--coral)] truncate max-w-[120px]">
                                                            {worker.currentTaskId || "—"}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
