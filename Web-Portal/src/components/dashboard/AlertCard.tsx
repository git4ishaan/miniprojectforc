"use client";

import { Card } from "@/components/ui/Card";
import { AlertTriangle, ArrowUpRight, CheckCircle2, Info } from "lucide-react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";

export default function AlertCard() {
    const alert = useQuery(api.alerts.getLatest);
    const acknowledge = useMutation(api.alerts.acknowledge);

    if (alert === undefined) {
        return (
            <Card className="bg-[var(--bg-card)] border-[var(--border)] relative overflow-hidden h-[140px] flex items-center justify-center animate-pulse">
                <div className="w-8 h-8 rounded-full bg-white/10" />
            </Card>
        );
    }

    if (alert === null) {
        return (
            <Card className="bg-[var(--bg-card)] text-white border-[var(--border)] relative overflow-hidden h-[140px] flex items-center justify-center opacity-50 glass-card">
                <div className="flex flex-col items-center gap-2">
                    <CheckCircle2 className="text-green-500" size={24} />
                    <span className="text-sm font-medium">System Nominal</span>
                </div>
            </Card>
        );
    }

    const isCritical = alert.severity === "critical";
    const colorClass = isCritical ? "text-red-500" : (alert.severity === "warning" ? "text-[#F59E0B]" : "text-blue-500");
    const bgClass = isCritical ? "bg-red-500" : (alert.severity === "warning" ? "bg-[#F59E0B]" : "bg-blue-500");

    return (
        <Card className="bg-[var(--bg-card)] text-white relative overflow-hidden group glass-base glass-hover border-[var(--border)]">
            <div className="p-4 flex items-start gap-4">
                {/* Icon */}
                <div className={`w-12 h-12 rounded-2xl ${bgClass} flex items-center justify-center flex-shrink-0 text-black`}>
                    <AlertTriangle size={24} strokeWidth={2.5} />
                </div>

                <div className="flex-1">
                    <div className="flex justify-between items-start">
                        <h3 className={`font-[family-name:var(--font-heading)] text-sm font-bold uppercase tracking-wide ${colorClass} mb-1`}>
                            {alert.type.replace(/_/g, " ")}
                        </h3>
                        <button
                            onClick={() => acknowledge({ alertId: alert._id })}
                            className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center hover:bg-gray-200 transition-colors"
                            title="Acknowledge"
                        >
                            <ArrowUpRight size={16} />
                        </button>
                    </div>

                    <p className="text-sm text-[var(--text-secondary)] leading-tight mb-3">
                        {alert.message}
                        <br />
                        <span className={`text-xs ${colorClass} font-mono mt-1 inline-block`}>
                            {new Date(alert.createdAt).toLocaleTimeString()}
                        </span>
                    </p>
                </div>
            </div>
        </Card>
    );
}
