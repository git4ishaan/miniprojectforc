"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Loader2, MapPin, Maximize2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useState } from "react";

export default function WorkerMap() {
    const workers = useQuery(api.workers.list);
    const [isExpanded, setIsExpanded] = useState(false);

    if (!workers) {
        return (
            <Card className="bg-[#B8DDE8] border-none text-[#1C1E21] h-[300px] flex items-center justify-center">
                <Loader2 className="animate-spin text-[#2A4A55]" />
            </Card>
        );
    }

    // Mock locations for "Stylized Campus Map"
    // We'll define a few "Labs" with % coordinates
    const labs = [
        { name: "VY-302", x: 20, y: 30 },
        { name: "VY-405", x: 70, y: 20 },
        { name: "VY-501", x: 50, y: 60 },
        { name: "VY-104", x: 30, y: 80 },
    ];

    // Assign workers to labs based on ID (deterministic mock)
    const activeWorkers = workers.filter(w => w.status !== "offline");

    return (
        <Card className={`bg-[#B8DDE8] border-none text-[#1C1E21] relative overflow-hidden transition-all duration-300 ${isExpanded ? 'h-[500px]' : 'h-[300px]'}`}>
            {/* Header */}
            <div className="absolute top-6 left-6 z-10 flex justify-between w-[calc(100%-48px)]">
                <div>
                    <h3 className="font-[family-name:var(--font-heading)] font-bold text-lg tracking-tight text-[#0E0F11]">WORKER MAP</h3>
                    <div className="flex gap-2 mt-1">
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white/50 text-[#2A4A55] border border-[#2A4A55]/10">
                            {workers.length} Total Nodes
                        </span>
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white/50 text-[#E05A47] border border-[#E05A47]/10">
                            {activeWorkers.length} Active
                        </span>
                    </div>
                </div>

                <button
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="p-2 rounded-full bg-white/20 hover:bg-white/40 text-[#2A4A55] transition-colors"
                >
                    <Maximize2 size={18} />
                </button>
            </div>

            {/* Stylized Map Background (SVG) */}
            <div className="absolute inset-0 opacity-40 mix-blend-multiply pointer-events-none">
                <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                    <path d="M10,10 Q50,5 90,10 T90,90 T10,90 Z" fill="none" stroke="white" strokeWidth="0.5" strokeDasharray="4 4" />
                    <circle cx="20" cy="30" r="15" fill="white" fillOpacity="0.2" />
                    <circle cx="70" cy="20" r="12" fill="white" fillOpacity="0.2" />
                    <circle cx="50" cy="60" r="18" fill="white" fillOpacity="0.2" />
                    <circle cx="30" cy="80" r="10" fill="white" fillOpacity="0.2" />
                    {/* Connection lines */}
                    <path d="M20,30 L70,20 L50,60 L30,80 Z" fill="none" stroke="white" strokeWidth="0.2" opacity="0.5" />
                </svg>
            </div>

            {/* Pins */}
            <div className="absolute inset-0 top-16">
                {labs.map((lab, i) => {
                    // Count workers in this lab (mock logic: workerId % 4 === i)
                    const workersInLab = workers.filter(w => (w.workerId % 4) === i);
                    const activeInLab = workersInLab.filter(w => w.status === 'executing').length;
                    const hasActive = activeInLab > 0;

                    return (
                        <div
                            key={i}
                            className="absolute transform -translate-x-1/2 -translate-y-1/2 group cursor-pointer"
                            style={{ left: `${lab.x}%`, top: `${lab.y}%` }}
                        >
                            {/* Pulse effect if active */}
                            {hasActive && (
                                <span className="absolute inline-flex h-full w-full rounded-full bg-[#E05A47] opacity-20 animate-ping"></span>
                            )}

                            {/* Pin Icon */}
                            <div className={`relative flex items-center justify-center w-8 h-8 rounded-full border-2 shadow-lg transition-transform group-hover:scale-110 ${hasActive ? 'bg-[#E05A47] border-white text-white' : 'bg-white border-[#2A4A55] text-[#2A4A55]'}`}>
                                <MapPin size={16} fill={hasActive ? "currentColor" : "none"} />
                                {hasActive && (
                                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-[#E05A47] border-2 border-white rounded-full"></span>
                                )}
                            </div>

                            {/* Label / Tooltip */}
                            <div className="absolute left-1/2 bottom-full mb-2 -translate-x-1/2 w-max opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
                                <div className="bg-[#161719] text-white text-xs rounded-lg py-1 px-2 shadow-xl border border-[var(--border)]">
                                    <div className="font-bold mb-0.5">{lab.name}</div>
                                    <div className="text-[var(--text-secondary)]">Nodes: {workersInLab.length}</div>
                                    <div className="text-[var(--coral)]">Active: {activeInLab}</div>
                                </div>
                                {/* Triangle arrow */}
                                <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[6px] border-t-[#161719] mx-auto"></div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </Card>
    );
}
