"use client";

import AdminTaskTable from "@/components/admin/AdminTaskTable";

export default function AdminTasksPage() {
    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-[family-name:var(--font-heading)] font-bold">Task Management</h1>
            <p className="text-[var(--text-secondary)]">Full history and control over all system tasks.</p>

            <AdminTaskTable />
        </div>
    );
}
