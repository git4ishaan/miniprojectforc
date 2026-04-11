"use client";

import TaskTable from "@/components/tasks/TaskTable";
import ActiveTasksCard from "@/components/dashboard/ActiveTasksCard";
import QuickSubmitCard from "@/components/dashboard/QuickSubmitCard";
import SystemStatusCard from "@/components/dashboard/SystemStatusCard";

export default function Dashboard() {
    return (
        <div className="flex-1 w-full space-y-6">
            {/* Welcome & Context */}
            <div className="space-y-2">
                <h1 className="text-2xl md:text-3xl font-[family-name:var(--font-heading)] font-bold">
                    Welcome back, Student
                </h1>
                <p className="text-[var(--text-secondary)]">
                    Submit and track your distributed computing tasks.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                {/* Active Tasks Widget */}
                <ActiveTasksCard userId="demo_user" />

                {/* Quick Submit Widget */}
                <QuickSubmitCard />

                {/* System Status Widget */}
                <SystemStatusCard />

                {/* Task Table - Full Width */}
                <div className="col-span-1 md:col-span-3">
                    <TaskTable />
                </div>
            </div>
        </ div>
    );
}
