"use client";

import { Card } from "@/components/ui/Card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";

export default function ResourceUsageChart({ userId }: { userId?: string }) {
    const stats = useQuery(api.metrics.getDashboardStats, { userId });

    if (!stats) return <div className="h-[300px] w-full animate-pulse bg-white/5 rounded-xl"></div>;

    const data = [
        { name: 'Avg CPU (Cores)', value: parseFloat(stats.avgCpu?.toFixed(1) || "0"), full: 8 }, // Assuming 8 core max for viz scale
        { name: 'Avg RAM (MB)', value: parseFloat(stats.avgMem?.toFixed(0) || "0"), full: 4096 }, // Scale differently?
    ];

    // Normalized data for visualization if needed, but let's just show raw for now with custom tooltip
    // Actually, distinct scales are hard on one chart. Let's do two simple bars or side-by-side.
    // Better: Two separate mini-gauges or just a horizontal bar chart.

    return (
        <Card className="bg-[#161719] border border-[var(--border)] relative overflow-hidden h-[350px]">
            <div className="p-6 h-full flex flex-col">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2">Avg Resource Usage</h3>
                <p className="text-xs text-[var(--text-secondary)] mb-6">Average resources requested per task.</p>

                <div className="flex-1 flex flex-col justify-center gap-8">
                    {/* CPU Bar */}
                    <div>
                        <div className="flex justify-between text-sm mb-2">
                            <span className="text-[var(--text-secondary)]">CPU Cores</span>
                            <span className="font-mono font-bold text-white">{stats.avgCpu?.toFixed(1)} <span className="text-xs text-white/40">/ 8</span></span>
                        </div>
                        <div className="w-full h-3 bg-white/5 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-[var(--coral)] transition-all duration-1000"
                                style={{ width: `${Math.min((stats.avgCpu || 0) / 8 * 100, 100)}%` }}
                            />
                        </div>
                    </div>

                    {/* RAM Bar */}
                    <div>
                        <div className="flex justify-between text-sm mb-2">
                            <span className="text-[var(--text-secondary)]">Memory (RAM)</span>
                            <span className="font-mono font-bold text-white">{stats.avgMem?.toFixed(0)} <span className="text-xs text-white/40">MB</span></span>
                        </div>
                        <div className="w-full h-3 bg-white/5 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-[var(--purple)] transition-all duration-1000"
                                style={{ width: `${Math.min((stats.avgMem || 0) / 4096 * 100, 100)}%` }}
                            />
                        </div>
                    </div>

                    <div className="mt-auto p-4 bg-white/5 rounded-lg border border-white/5">
                        <div className="flex justify-between items-center text-xs">
                            <span className="text-[var(--text-secondary)]">Avg Execution Time</span>
                            <span className="font-mono font-bold text-[var(--teal)]">{(stats.avgExecutionTime || 0).toFixed(2)}ms</span>
                        </div>
                    </div>
                </div>
            </div>
        </Card>
    );
}
