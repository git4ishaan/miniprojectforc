"use client";

import { Card } from "@/components/ui/Card";
import { Server, Activity, Power, Terminal, Cpu } from "lucide-react";

interface WorkerCardProps {
    id: number;
    hostname: string;
    status: "idle" | "executing" | "offline";
    cpu: number;
    memory: number;
    task?: string;
}

export default function WorkerCard({ worker, readonly = false }: { worker: WorkerCardProps, readonly?: boolean }) {
    const { id, hostname, status, cpu, memory, task } = worker;
    const statusColor = status === 'executing' ? 'text-blue-400' : status === 'idle' ? 'text-green-400' : 'text-red-400';
    const statusBg = status === 'executing' ? 'bg-blue-500/10' : status === 'idle' ? 'bg-green-500/10' : 'bg-red-500/10';

    return (
        <Card className="bg-[#161719] border border-[var(--border)] relative overflow-hidden group hover:border-[var(--coral)]/50 transition-colors">
            <div className="p-6">
                {/* Header */}
                <div className="flex justify-between items-start mb-6">
                    <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${statusBg} ${statusColor}`}>
                            <Server size={20} />
                        </div>
                        <div>
                            <h3 className="font-[family-name:var(--font-heading)] font-bold text-lg text-white">{hostname}</h3>
                            <div className="flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${status === 'executing' ? 'bg-blue-500 animate-pulse' : status === 'idle' ? 'bg-green-500' : 'bg-red-500'}`}></span>
                                <span className={`text-xs uppercase font-bold tracking-wide ${statusColor}`}>{status}</span>
                            </div>
                        </div>
                    </div>

                    {
                        !readonly && (
                            <button className="text-[var(--text-secondary)] hover:text-white transition-colors">
                                <Power size={18} />
                            </button>
                        )
                    }
                </div>

                {/* Metrics */}
                <div className="space-y-4 mb-6">
                    <div>
                        <div className="flex justify-between text-xs mb-1 text-[var(--text-secondary)]">
                            <span className="flex items-center gap-1"><Cpu size={12} /> CPU Usage</span>
                            <span className="font-mono text-white">{cpu.toFixed(2)}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                            <div className="h-full bg-[var(--coral)] transition-all duration-500" style={{ width: `${cpu}%` }}></div>
                        </div>
                    </div>

                    <div>
                        <div className="flex justify-between text-xs mb-1 text-[var(--text-secondary)]">
                            <span className="flex items-center gap-1"><Activity size={12} /> Memory</span>
                            <span className="font-mono text-white">{memory.toFixed(2)} MB</span>
                        </div>
                        <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                            <div className="h-full bg-[var(--purple)] transition-all duration-500" style={{ width: `${(memory / 16384) * 100}%` }}></div>
                        </div>
                    </div>
                </div>

                {/* Current Task */}
                {status === 'executing' && task && (
                    <div className="bg-black/20 rounded-lg p-3 border border-white/5 mb-4">
                        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] mb-1">
                            <Terminal size={12} />
                            <span>Executing:</span>
                        </div>
                        <div className="font-mono text-sm text-white truncate">{task}</div>
                    </div>
                )}

                {/* Actions - Hidden if ReadOnly */}
                {!readonly && (
                    <div className="grid grid-cols-2 gap-3 pt-2">
                        <button className="flex items-center justify-center gap-2 p-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium transition-colors border border-white/5">
                            <Terminal size={14} />
                            Logs
                        </button>
                        <button className="flex items-center justify-center gap-2 p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-medium transition-colors border border-red-500/10">
                            <Power size={14} />
                            Stop
                        </button>
                    </div>
                )}
            </div>
        </Card>
    );
}
