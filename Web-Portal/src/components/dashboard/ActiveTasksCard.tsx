"use client";

import { Card } from "@/components/ui/Card";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Loader2, Activity, Play, Clock, CheckCircle2 } from "lucide-react";

export default function ActiveTasksCard({ userId }: { userId?: string }) {
    const stats = useQuery(api.metrics.getDashboardStats, { userId });

    if (!stats) {
        return (
            <Card className="bg-[#161719] border border-[var(--border)] h-full min-h-[140px] flex items-center justify-center animate-pulse">
                <Loader2 className="animate-spin text-[var(--coral)]" />
            </Card>
        );
    }

    const queued = stats.queuedTasks || 0;
    // We don't have explicit 'executing' in stats yet, but we can infer or just show queued for now.
    // Actually, let's try to get a more "alive" feel.
    // Total Active = Queued + Executing (if we had it). 
    // For now, let's highlight Queued as "Pending Execution".

    // NOTE: Real "Executing" count per user needs backend update, but for now we'll focus on Queued
    // and maybe "Completed Today" (which we might have if we filtered by time, but stats is total).

    const totalActive = queued;

    return (
        <Card className="bg-[#161719] border border-[var(--border)] relative overflow-hidden h-full min-h-[140px] flex flex-col justify-between p-6 group hover:border-[var(--coral)]/50 transition-colors col-span-1">

            <div className="flex justify-between items-start">
                <div>
                    <h3 className="text-sm font-bold text-[var(--text-secondary)] uppercase tracking-wider">Active Tasks</h3>
                    <div className="text-4xl font-mono font-bold text-white mt-2 flex items-baseline gap-2">
                        {totalActive}
                        <span className="text-sm font-sans font-normal text-[var(--text-secondary)]">in queue</span>
                    </div>
                </div>
                <div className={`p-3 rounded-xl bg-[var(--coral)]/10 text-[var(--coral)]`}>
                    <Activity size={24} />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-white/5">
                <div className="flex items-center gap-2">
                    <Clock size={14} className="text-yellow-500" />
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                        <span className="text-white font-mono">{queued}</span> Queued
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-green-500" />
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                        <span className="text-white font-mono">{stats.completedTasks}</span> Completed
                    </span>
                </div>
            </div>
        </Card>
    );
}
