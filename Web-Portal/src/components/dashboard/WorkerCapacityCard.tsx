"use client";

import { Card } from "@/components/ui/Card";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { ChevronDown, MoveUpRight } from "lucide-react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";

export default function WorkerCapacityCard() {
    const capacityData = useQuery(api.metrics.getWorkerCapacity);
    const stats = useQuery(api.metrics.getDashboardStats, {});

    if (capacityData === undefined || stats === undefined) {
        return (
            <Card className="bg-[var(--bg-card)] border-[var(--border)] relative overflow-hidden h-full flex items-center justify-center animate-pulse">
                <div className="flex flex-col gap-4 items-center w-full p-8">
                    <div className="w-1/2 h-6 bg-white/10 rounded-lg"></div>
                    <div className="w-full h-24 bg-white/5 rounded-lg mt-4"></div>
                </div>
            </Card>
        )
    }

    const latestCapacity = capacityData && capacityData.length > 0 ? capacityData[capacityData.length - 1].capacity : 0;

    return (
        <Card className="bg-[var(--purple)]/90 text-white border-none relative overflow-hidden glass-base">
            {/* Background Gradients */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 blur-3xl rounded-full" />

            <div className="p-6 h-full flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-[family-name:var(--font-heading)] uppercase tracking-wide">Cluster Load</h2>
                    <button className="px-3 py-1 rounded-full bg-white/10 text-xs font-medium flex items-center gap-1 hover:bg-white/20 transition-colors">
                        Real-time <ChevronDown size={12} />
                    </button>
                </div>

                {/* Daily stats row */}
                <div className="flex justify-between items-center mb-6">
                    {/* Only show last 5 data points to fit */}
                    {capacityData?.slice(-5).map((item: any, i: number) => (
                        <div key={i} className="flex flex-col items-center gap-2">
                            <span className="text-[10px] opacity-70">{item.name}</span>
                            <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold border border-white/20
                            ${item.capacity > 80 ? 'bg-[var(--bg-card)] text-white' : 'bg-white text-[var(--purple)]'}
                            `}
                            >
                                {item.capacity}%
                            </div>
                        </div>
                    ))}
                </div>

                {/* Area Chart */}
                <div className="flex-1 min-h-[80px] -mx-2">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={capacityData || []}>
                            <defs>
                                <linearGradient id="capacityGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="white" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="white" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <Tooltip
                                cursor={{ stroke: 'rgba(255,255,255,0.2)' }}
                                contentStyle={{ backgroundColor: '#161719', border: 'none', borderRadius: '8px', color: '#fff' }}
                            />
                            <Area
                                type="monotone"
                                dataKey="capacity"
                                stroke="white"
                                strokeWidth={2}
                                fill="url(#capacityGradient)"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                {/* Legend */}
                <div className="flex items-center gap-4 mt-2">
                    <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full bg-white"></div>
                        <span className="text-[10px] font-medium opacity-80">Total Utilization</span>
                    </div>
                </div>
            </div>
        </Card>
    );
}
