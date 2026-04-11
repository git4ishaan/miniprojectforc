import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { MoveUpRight, Settings, ChevronDown } from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, Cell } from "recharts";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";

export default function TaskVolumeCard({ title = "Tasks Submitted", userId }: { title?: string, userId?: string }) {
    const [range, setRange] = useState("7d");
    const volumeData = useQuery(api.metrics.getTaskVolume, { userId, range });
    const stats = useQuery(api.metrics.getDashboardStats, { userId });

    if (volumeData === undefined || stats === undefined) {
        return (
            <Card className="col-span-2 bg-[var(--bg-card)] border-[var(--border)] relative overflow-hidden h-full flex items-center justify-center animate-pulse">
                <div className="flex flex-col gap-4 items-center w-full p-8">
                    <div className="w-1/3 h-8 bg-white/10 rounded-lg"></div>
                    <div className="w-full h-32 bg-white/5 rounded-lg mt-4"></div>
                </div>
            </Card>
        )
    }

    // Calculate growth (mock for now or derive from history)
    const taskCount = stats?.totalTasks || 0;
    const completionRate = stats?.totalTasks ? ((stats.completedTasks / stats.totalTasks) * 100).toFixed(1) : "0";

    return (
        <Card className="col-span-2 h-full w-full bg-[var(--coral)]/90 text-black border-none relative overflow-hidden glass-base">
            {/* Background Texture/Gradient */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />

            <div className="p-6 flex flex-col h-full relative z-10">
                {/* Header */}
                <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-black/10 rounded-xl">
                            <BoxIcon />
                        </div>
                        <h2 className="text-2xl font-[family-name:var(--font-heading)] uppercase tracking-wide opacity-80">{title}</h2>
                    </div>

                    <div className="flex gap-2">
                        <div className="relative group">
                            <select
                                value={range}
                                onChange={(e) => setRange(e.target.value)}
                                className="appearance-none bg-black/10 hover:bg-black/20 transition-colors rounded-full px-4 py-1 pr-8 text-xs font-medium cursor-pointer border-none outline-none"
                            >
                                <option value="7d">This Week</option>
                                <option value="30d">This Month</option>
                            </select>
                            <ChevronDown size={12} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-60" />
                        </div>
                    </div>
                </div>

                {/* Metrics Row */}
                <div className="flex items-end justify-between flex-1 mt-auto md:mt-0 mb-6 md:mb-0 gap-5">
                    <div className="h-[120px] w-full">
                        {/* Chart */}
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={volumeData || []}>
                                <XAxis
                                    dataKey="name"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: 'rgba(0,0,0,0.5)', fontSize: 10 }}
                                    interval={range === "30d" ? 4 : 0}
                                />
                                <Tooltip
                                    cursor={{ fill: 'rgba(0,0,0,0.1)', radius: 4 }}
                                    contentStyle={{ backgroundColor: '#161719', border: 'none', borderRadius: '8px', color: '#fff' }}
                                />
                                <Bar dataKey="tasks" radius={[4, 4, 4, 4]}>
                                    {volumeData?.map((entry: any, index: number) => (
                                        <Cell key={`cell-${index}`} fill={index === (volumeData.length - 1) ? '#161719' : 'rgba(255,255,255,0.2)'} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    <div className="flex flex-col items-end gap-6 md:items-center md:pt-4 h-full">
                        <div className="text-right">
                            <div className="flex items-center justify-end gap-2 mb-1">
                                <span className="text-xs font-bold opacity-60 uppercase tracking-wider">Total Tasks</span>
                                <span className="bg-black text-white text-[10px] px-1.5 py-0.5 rounded-full">+7.5%</span>
                            </div>
                            <div className="text-3xl font-[family-name:var(--font-mono)] font-bold">{taskCount}</div>
                        </div>

                        <div className="text-right">
                            <div className="flex items-center justify-end gap-2 mb-1">
                                <span className="text-xs font-bold opacity-60 uppercase tracking-wider">Completion Rate</span>
                                <span className="bg-black text-white text-[10px] px-1.5 py-0.5 rounded-full">{completionRate}%</span>
                            </div>
                            <div className="text-2xl font-[family-name:var(--font-mono)] font-bold flex items-baseline gap-2 justify-end">
                                {stats?.activeWorkers || 0}
                                <span className="text-[10px] font-normal leading-tight opacity-60 w-12 text-left">Active Workers</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </Card>
    );
}

function BoxIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M21 16V8.00002C20.9996 7.6493 20.9071 7.30483 20.7315 7.00119C20.556 6.69754 20.3037 6.44539 20 6.27002L13 2.27002C12.696 2.09449 12.3511 2.00208 12 2.00208C11.6489 2.00208 11.304 2.09449 11 2.27002L4 6.27002C3.69626 6.44539 3.44398 6.69754 3.26846 7.00119C3.09294 7.30483 3.00036 7.6493 3 8.00002V16C3.00036 16.3508 3.09294 16.6952 3.26846 16.9989C3.44398 17.3025 3.69626 17.5547 4 17.73L11 21.73C11.304 21.9056 11.6489 21.998 12 21.998C12.3511 21.998 12.696 21.9056 13 21.73L20 17.73C20.3037 17.5547 20.556 17.3025 20.7315 16.9989C20.9071 16.6952 20.9996 16.3508 21 16Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M3.27002 6.96002L12 12.01L20.73 6.96002" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M12 22.08V12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}
