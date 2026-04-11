"use client";

import TaskVolumeCard from "@/components/dashboard/TaskVolumeCard";
import OperationalTimingCard from "@/components/dashboard/OperationalTimingCard";
import SuccessRateChart from "@/components/analytics/SuccessRateChart";
import ResourceUsageChart from "@/components/analytics/ResourceUsageChart";
import { useUser } from "@clerk/nextjs";

export default function AnalyticsPage() {
    const { user } = useUser();
    const userId = user?.id;

    if (!userId) return <div className="text-[var(--text-secondary)]">Loading analytics...</div>;

    return (
        <div className="space-y-6">
            <div className="flex items-start flex-col gap-1">
                <h1 className="text-3xl font-[family-name:var(--font-heading)] font-bold">Analytics & performance</h1>
                <p className="text-[var(--text-secondary)]">Deep dive into your task execution metrics.</p>
            </div>

            {/* Row 1: Key Metrics Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <SuccessRateChart userId={userId} />
                <ResourceUsageChart userId={userId} />
            </div>

            {/* Row 2: Historical Volume */}
            <div className="flex gap-6 w-full md:flex-row flex-col">
                <TaskVolumeCard title="My Task Volume History" userId={userId} />
                <OperationalTimingCard userId={userId} />
            </div>
        </div>
    );
}
