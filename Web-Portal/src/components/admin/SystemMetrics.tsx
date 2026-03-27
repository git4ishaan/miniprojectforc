"use client";

import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { Gauge, HardDrive, Network, Thermometer } from "lucide-react";

type Metric = {
    label: string;
    value: string;
    hint: string;
    icon: ReactNode;
    accent: string;
};

const METRICS: Metric[] = [
    {
        label: "Cluster CPU",
        value: "68%",
        hint: "Rolling 5m average",
        icon: <Gauge size={18} />,
        accent: "text-[var(--coral)]",
    },
    {
        label: "Aggregate RAM",
        value: "54 GiB / 96 GiB",
        hint: "Across online workers",
        icon: <HardDrive size={18} />,
        accent: "text-[var(--purple)]",
    },
    {
        label: "Ingress / egress",
        value: "1.2 / 0.8 Gbps",
        hint: "North campus link",
        icon: <Network size={18} />,
        accent: "text-[var(--teal)]",
    },
    {
        label: "Thermal headroom",
        value: "OK",
        hint: "Worst rack within spec",
        icon: <Thermometer size={18} />,
        accent: "text-emerald-400",
    },
];

export default function SystemMetrics() {
    return (
        <Card className="border-[var(--border)] bg-[var(--bg-card)]">
            <div className="border-b border-[var(--border)] p-5">
                <h2 className="font-[family-name:var(--font-heading)] text-lg font-bold text-white">System metrics</h2>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    High-level telemetry placeholders for the admin dashboard (mock values).
                </p>
            </div>
            <div className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-4">
                {METRICS.map((m) => (
                    <div
                        key={m.label}
                        className="rounded-xl border border-[var(--border)] bg-[#0E0F11] p-4 transition-colors hover:border-white/15"
                    >
                        <div className={`mb-2 flex items-center gap-2 ${m.accent}`}>
                            {m.icon}
                            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                                {m.label}
                            </span>
                        </div>
                        <p className="font-mono text-xl font-semibold text-white">{m.value}</p>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">{m.hint}</p>
                    </div>
                ))}
            </div>
        </Card>
    );
}
