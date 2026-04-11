"use client";

import { Card } from "@/components/ui/Card";
import { ArrowUpRight } from "lucide-react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";

export default function OperationalTimingCard({ userId }: { userId?: string }) {
    const stats = useQuery(api.metrics.getDashboardStats, { userId });

    // Convert avgExecutionTime (ms) to seconds or minutes
    const avgTimeMs = stats?.avgExecutionTime;

    return (
        <Card className="bg-[#161719] border-[var(--border)] h-full relative overflow-hidden flex flex-col items-center justify-center text-center p-6 w-full h-full">
            <div className="relative mb-4">
                {/* Abstract Clock Visualization */}
                <svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="60" cy="60" r="58" stroke="white" strokeOpacity="0.1" strokeWidth="4" />
                    <circle cx="60" cy="60" r="48" stroke="var(--coral)" strokeWidth="2" strokeDasharray="4 4" className="animate-spin-slow" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-lg font-bold font-mono">{avgTimeMs?.toFixed(2) || 0.0}ms</span>
                </div>
            </div>

            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">Avg Execution Time</h3>
            <p className="text-xs text-[var(--text-muted)]">Across {stats?.completedTasks || 0} completed tasks</p>
        </Card>
    );
}
