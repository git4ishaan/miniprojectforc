"use client";

import SystemThroughputChart from "@/components/admin/SystemThroughputChart";
import WorkerReliabilityChart from "@/components/analytics/WorkerReliabilityChart";
import UserLeaderboard from "@/components/analytics/UserLeaderboard";

export default function AdminAnalyticsPage() {
    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-[family-name:var(--font-heading)] font-bold">System Analytics</h1>
            <p className="text-[var(--text-secondary)]">Comprehensive view of distributed system performance.</p>

            {/* Row 1: Throughput & Reliability */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="col-span-1 lg:col-span-2">
                    <SystemThroughputChart />
                </div>
                <div className="col-span-1">
                    <WorkerReliabilityChart />
                </div>
            </div>

            {/* Row 2: User Leaderboard */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <UserLeaderboard />
            </div>
        </div>
    );
}
