"use client";

import WorkerList from "@/components/workers/WorkerList";
import WorkerMap from "@/components/dashboard/WorkerMap";

export default function AdminWorkersPage() {
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-[family-name:var(--font-heading)] font-bold">Worker Management</h1>
                    <p className="text-[var(--text-secondary)]">Monitor and manage computation nodes.</p>
                </div>
                {/* Future: Add "Shutdown All" or generic controls here */}
            </div>

            <WorkerMap />
            <WorkerList />
        </div>
    );
}
