"use client";

import { Card } from "@/components/ui/Card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";

const COLORS = ['#22C55E', '#EF4444', '#F59E0B']; // Success, Failed, Queued

export default function SuccessRateChart({ userId }: { userId?: string }) {
    const stats = useQuery(api.metrics.getDashboardStats, { userId });

    if (!stats) return <div className="h-[300px] w-full animate-pulse bg-white/5 rounded-xl"></div>;

    const data = [
        { name: 'Completed', value: stats.completedTasks },
        { name: 'Failed', value: stats.failedTasks },
        { name: 'Queued', value: stats.queuedTasks },
    ];

    // Filter out zero values to avoid ugly empty segments
    const activeData = data.filter(d => d.value > 0);

    return (
        <Card className="bg-[#161719] border border-[var(--border)] relative overflow-hidden h-[350px]">
            <div className="p-6 h-full flex flex-col">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2">Task Success Rate</h3>
                <p className="text-xs text-[var(--text-secondary)] mb-4">Distribution of task outcomes.</p>

                <div className="flex-1 w-full relative">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={activeData}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={80}
                                paddingAngle={5}
                                dataKey="value"
                            >
                                {activeData.map((entry, index) => {
                                    let color = COLORS[0];
                                    if (entry.name === 'Failed') color = COLORS[1];
                                    if (entry.name === 'Queued') color = COLORS[2];
                                    return <Cell key={`cell-${index}`} fill={color} stroke="none" />;
                                })}
                            </Pie>
                            <Tooltip
                                contentStyle={{ backgroundColor: '#0E0F11', borderColor: '#27272A', borderRadius: '8px' }}
                                itemStyle={{ color: '#fff' }}
                            />
                            <Legend verticalAlign="bottom" height={36} iconType="circle" />
                        </PieChart>
                    </ResponsiveContainer>

                    {/* Center Text */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none pb-8">
                        <div className="text-center">
                            <div className="text-2xl font-bold font-mono text-white">
                                {stats.completedTasks + stats.failedTasks + stats.queuedTasks}
                            </div>
                            <div className="text-[10px] uppercase tracking-widest text-[var(--text-secondary)]">Total</div>
                        </div>
                    </div>
                </div>
            </div>
        </Card>
    );
}
