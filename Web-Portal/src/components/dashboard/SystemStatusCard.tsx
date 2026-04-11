"use client";

import { Card } from "@/components/ui/Card";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Server, Activity, ShieldCheck, Wifi } from "lucide-react";

export default function SystemStatusCard() {
    const workers = useQuery(api.workers.list);

    // Calculate stats safely
    const totalWorkers = workers?.length || 0;
    const activeWorkers = workers?.filter(w => w.status === 'executing').length || 0;
    const onlineWorkers = workers?.filter(w => w.status !== 'offline').length || 0;

    const isHealthy = onlineWorkers > 0;

    return (
        <Card className="bg-[#161719] border border-[var(--border)] relative overflow-hidden h-full min-h-[140px] flex flex-col justify-between p-6 col-span-1 group hover:border-[var(--teal)]/50 transition-colors">
            <div className="flex justify-between items-start">
                <div>
                    <h3 className="text-sm font-bold text-[var(--text-secondary)] uppercase tracking-wider">System Status</h3>
                    <div className="flex items-center gap-3 mt-2">
                        <div className={`text-2xl font-[family-name:var(--font-heading)] font-bold ${isHealthy ? 'text-white' : 'text-[var(--danger)]'}`}>
                            {isHealthy ? 'Online' : 'Offline'}
                        </div>
                        <span className={`flex h-3 w-3 rounded-full ${isHealthy ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
                    </div>
                </div>
                <div className={`p-3 rounded-xl bg-[var(--teal)]/10 text-[var(--teal)]`}>
                    <Activity size={24} />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-white/5">
                <div className="flex items-center gap-2">
                    <Server size={14} className="text-[var(--teal)]" />
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                        <span className="text-white font-mono">{onlineWorkers}/{totalWorkers}</span> Nodes Active
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <Wifi size={14} className="text-green-500" />
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                        Latency <span className="text-white font-mono">12ms</span>
                    </span>
                </div>
            </div>
        </Card>
    );
}
