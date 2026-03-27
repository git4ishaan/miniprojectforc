"use client";

import TaskTable from "@/components/tasks/TaskTable";
import TaskSubmitForm from "@/components/tasks/TaskSubmitForm";
import TaskList from "@/components/tasks/TaskList";
import ActiveTasksCard from "@/components/dashboard/ActiveTasksCard";
import QuickSubmitCard from "@/components/dashboard/QuickSubmitCard";
import SystemStatusCard from "@/components/dashboard/SystemStatusCard";

export default function Dashboard() {
    return (
        <div className="flex-1 w-full space-y-8">
            {/* Welcome & Context — main student view */}
            <div className="space-y-2">
                <h1 className="text-2xl md:text-3xl font-[family-name:var(--font-heading)] font-bold">
                    Welcome back, Student
                </h1>
                <p className="text-[var(--text-secondary)]">
                    Submit Python jobs, watch the simulated queue, and track live tasks from the cluster.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                <ActiveTasksCard userId="demo_user" />
                <QuickSubmitCard />
                <SystemStatusCard />
            </div>

            <div className="grid grid-cols-1 gap-8 xl:grid-cols-2 xl:items-start">
                <TaskSubmitForm />
                <TaskList />
            </div>

            <div className="w-full">
                <TaskTable />
            </div>
        </div>
    );
}
