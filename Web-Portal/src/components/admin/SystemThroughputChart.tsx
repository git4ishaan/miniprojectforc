"use client";

import { Card } from "@/components/ui/Card";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { api } from "../../../convex/_generated/api";
import { useQuery } from "convex/react";

export default function SystemThroughputChart() {
    const data = useQuery(api.metrics.getSystemThroughput);

    if (!data) return <div className="col-span-2 bg-[#161719] border border-[var(--border)] rounded-2xl md:h-full h-[300px] animate-pulse"></div>;

    return (
        <Card className="col-span-2 bg-[#161719] border-[var(--border)] relative overflow-hidden md:h-full h-[300px]">
            <div className="p-6 h-full flex flex-col">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-6">System Throughput (24h)</h3>

                <div className="flex-1 w-full relative">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data}>
                            <defs>
                                <linearGradient id="colorTasks" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#E05A47" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#E05A47" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fill: '#52525B', fontSize: 12 }} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#52525B', fontSize: 12 }} />
                            <Tooltip
                                contentStyle={{ backgroundColor: '#0E0F11', borderColor: '#27272A' }}
                                itemStyle={{ color: '#E05A47' }}
                            />
                            <Area type="monotone" dataKey="tasks" stroke="#E05A47" fillOpacity={1} fill="url(#colorTasks)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </Card>
    );
}
