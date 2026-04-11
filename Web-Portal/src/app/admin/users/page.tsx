"use client";

import UserTable from "@/components/admin/UserTable";
import { useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";

export default function UsersPage() {
    const recalculate = useMutation(api.users.recalculateTaskCounts);
    const [isRecalculating, setIsRecalculating] = useState(false);

    const handleRecalculate = async () => {
        if (!confirm("Recalculate task counts for all users?")) return;
        setIsRecalculating(true);
        try {
            const result = await recalculate();
            alert(result);
        } catch (e) {
            console.error(e);
            alert("Failed to recalculate");
        } finally {
            setIsRecalculating(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-[family-name:var(--font-heading)] font-bold">User Management</h1>
                    <p className="text-[var(--text-secondary)]">Manage system access and quotas.</p>
                </div>
                <button
                    onClick={handleRecalculate}
                    disabled={isRecalculating}
                    className="flex items-center gap-2 px-4 py-2 bg-[var(--bg-card)] border border-[var(--border)] rounded-lg text-sm hover:bg-[var(--bg-card-hover)] transition-colors disabled:opacity-50"
                >
                    {isRecalculating ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />}
                    Recalculate Counts
                </button>
            </div>

            <UserTable />
        </div>
    );
}
