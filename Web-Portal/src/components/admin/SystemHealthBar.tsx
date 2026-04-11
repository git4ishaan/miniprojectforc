"use client";

import { cn } from "@/lib/utils";
import { CheckCircle, AlertTriangle, Server, Database, Activity } from "lucide-react";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";

const SystemHealthPill = ({ label, status, icon: Icon }: { label: string, status: "healthy" | "warning" | "error" | "offline" | "busy", icon: any }) => {
    const styles: Record<string, string> = {
        healthy: "bg-green-500/10 text-green-500 border-green-500/20",
        busy: "bg-blue-500/10 text-blue-500 border-blue-500/20",
        warning: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
        error: "bg-red-500/10 text-red-500 border-red-500/20",
        offline: "bg-gray-500/10 text-gray-500 border-gray-500/20",
    };

    const statusLabels: Record<string, string> = {
        healthy: "Idle",
        busy: "Busy",
        warning: "Degraded",
        error: "Error",
        offline: "Offline"
    };

    return (
        <div className={cn("flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-mono mb-2 md:mb-0", styles[status] || styles.offline)}>
            <Icon size={14} />
            <span>{label}: {statusLabels[status] || status}</span>
        </div>
    );
}

export default function SystemHealthBar() {
    const health = useQuery(api.stats.getSystemHealth);

    if (!health) return <div className="h-16 w-full animate-pulse bg-[#161719] rounded-2xl border border-[var(--border)] mb-8"></div>;

    return (
        <div className="flex flex-wrap items-center gap-4 mb-8 p-4 rounded-2xl bg-[#161719] border border-[var(--border)]">
            <div className="flex items-center gap-2 mr-4 border-r border-[var(--border)] pr-4">
                <Activity className="text-[var(--coral)]" size={20} />
                <span className="text-sm font-bold text-white uppercase tracking-wider">System Status</span>
            </div>

            <SystemHealthPill label="Coordinator" status={health.coordinator as any} icon={Server} />
            <SystemHealthPill label="Database" status={health.database as any} icon={Database} />

            {/* Dynamic Worker Pills */}
            {health.workers.map((worker: any) => (
                <SystemHealthPill
                    key={worker.id}
                    label={worker.name}
                    status={worker.status}
                    icon={Server}
                />
            ))}

            {health.workers.length === 0 && (
                <span className="text-xs text-[var(--text-muted)] italic">No active workers found</span>
            )}

            <div className="ml-auto text-xs font-mono text-[var(--text-secondary)]">
                Latency: <span className={cn(
                    health.latency < 500 ? "text-green-500" :
                        health.latency < 2000 ? "text-yellow-500" : "text-red-500"
                )}>
                    {health.latency > 60000 ? ">60s" : `${health.latency}ms`}
                </span>
            </div>
        </div>
    );
}
