"use client";

import WorkerList from "@/components/workers/WorkerList";
import WorkerMap from "@/components/dashboard/WorkerMap";

export default function WorkersPage() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-[family-name:var(--font-heading)] font-bold">Network Workers</h1>
                <p className="text-[var(--text-secondary)]">View the status and capacity of available computation nodes.</p>
            </div>

            <div className="space-y-6">
                <WorkerMap />
                <WorkerList readonly={true} />
            </div>
        </div>
    );
}
