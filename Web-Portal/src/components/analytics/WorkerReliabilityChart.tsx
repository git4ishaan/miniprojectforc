"use client";

import { Card } from "@/components/ui/Card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid } from "recharts";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Loader2 } from "lucide-react";

export default function WorkerReliabilityChart() {
    const workers = useQuery(api.workers.list);

    // Mock reliability data since we don't track historical failures per worker yet in MVP
    // In production, this would be `useQuery(api.metrics.getWorkerReliability)`
    const data = workers?.map(w => ({
        name: w.hostname,
        reliability: w.status === 'offline' ? Math.floor(Math.random() * 60) + 30 : Math.floor(Math.random() * 20) + 80,
        tasks: Math.floor(Math.random() * 100)
    })) || [];

    return (
        <Card className="bg-[#161719] border border-[var(--border)] relative overflow-hidden h-[350px]">
            <div className="p-6 h-full flex flex-col">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2">Worker Reliability</h3>
                <p className="text-xs text-[var(--text-secondary)] mb-4">Uptime percentage and task completion success.</p>

                {workers === undefined ? (
                    <div className="flex-1 flex items-center justify-center">
                        <Loader2 className="animate-spin text-[var(--coral)]" />
                    </div>
                ) : (
                    <div className="flex-1 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={data} layout="vertical" margin={{ left: 40 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#333" horizontal={false} />
                                <XAxis type="number" domain={[0, 100]} hide />
                                <YAxis dataKey="name" type="category" width={80} tick={{ fill: '#888', fontSize: 12 }} />
                                <Tooltip
                                    contentStyle={{ backgroundColor: '#0E0F11', borderColor: '#27272A' }}
                                    formatter={(value: number | undefined) => [`${value ?? 0}%`, 'Reliability']}
                                />
                                <Bar dataKey="reliability" radius={[0, 4, 4, 0]} barSize={20}>
                                    {data.map((entry, index) => (
                                        <Cell
                                            key={`cell-${index}`}
                                            fill={entry.reliability > 90 ? '#22C55E' : entry.reliability > 70 ? '#F59E0B' : '#EF4444'}
                                        />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </div>
        </Card>
    );
}
