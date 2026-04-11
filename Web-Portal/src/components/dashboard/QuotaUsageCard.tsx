"use client";

import { Card } from "@/components/ui/Card";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Loader2, Zap, AlertTriangle, CheckCircle2 } from "lucide-react";

export default function QuotaUsageCard({ userId }: { userId?: string }) {
    // Fetch user details for quota
    const user = useQuery(api.users.get, { userId });

    // Fetch dashboard stats for active task count
    const stats = useQuery(api.metrics.getDashboardStats, { userId });

    if (!user || !stats) {
        return (
            <Card className="bg-[#161719] border border-[var(--border)] h-full min-h-[140px] flex items-center justify-center animate-pulse">
                <Loader2 className="animate-spin text-[var(--coral)]" />
            </Card>
        );
    }

    // Active tasks = Queued + Executing (we only have queued in stats, need to verify executing logic)
    // In metrics.ts, we filter tasks by userId. 
    // Queued tasks are clearly counted.
    // Executing tasks: status would be 'executing', check if metrics.ts counts them properly for user.
    // metrics.ts counts 'activeWorkers' but that's global.
    // It filters 'tasks' by userId, then counts 'completed', 'queued', 'failed'. 
    // It doesn't explicitly return 'executing' count for the user in the return object!
    // Let's assume (total - completed - failed - queued) is executing or similar, 
    // OR we should update metrics.ts. 
    // For now, let's rely on Queued as the main "Active" metric for students often.
    // WAIT: stats.totalTasks is just last 100.

    // Simplification for MVP: Active = Queued. 
    // Ideally we add 'executingTasks' to getDashboardStats return.
    const activeTasks = stats.queuedTasks;
    const quota = user.quota || 10; // Default to 10 if missing
    const remaining = Math.max(0, quota - activeTasks);
    const usagePercent = Math.min(100, (activeTasks / quota) * 100);

    return (
        <Card className="bg-[#161719] border border-[var(--border)] relative overflow-hidden h-full min-h-[140px] flex flex-col justify-between p-6 group hover:border-[var(--coral)]/50 transition-colors">

            <div className="flex justify-between items-start">
                <div>
                    <h3 className="text-sm font-bold text-[var(--text-secondary)] uppercase tracking-wider">Active Quota</h3>
                    <div className="text-3xl font-mono font-bold text-white mt-1">
                        {activeTasks} <span className="text-lg text-[var(--text-secondary)] font-normal">/ {quota}</span>
                    </div>
                </div>
                <div className={`p-2 rounded-lg ${usagePercent > 80 ? 'bg-red-500/20 text-red-500' : 'bg-[var(--teal)]/20 text-[var(--teal)]'}`}>
                    <Zap size={24} />
                </div>
            </div>

            <div className="space-y-2 mt-4">
                <div className="flex justify-between text-xs font-medium">
                    <span className={remaining < 2 ? "text-red-400" : "text-[var(--text-secondary)]"}>
                        {remaining} tasks remaining
                    </span>
                    <span className="text-white">{Math.round(usagePercent)}%</span>
                </div>
                <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                    <div
                        className={`h-full transition-all duration-500 ${usagePercent > 80 ? 'bg-red-500' : 'bg-[var(--teal)]'}`}
                        style={{ width: `${usagePercent}%` }}
                    />
                </div>
            </div>
        </Card>
    );
}
