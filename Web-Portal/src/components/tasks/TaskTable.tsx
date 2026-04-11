"use client";

import { Card } from "@/components/ui/Card";
import { Loader2, FileText, Eye } from "lucide-react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";

const StatusBadge = ({ status }: { status: string }) => {
    const styles = {
        running: "bg-blue-500/20 text-blue-400 border-blue-500/50",
        completed: "bg-green-500/20 text-green-400 border-green-500/50",
        failed: "bg-red-500/20 text-red-400 border-red-500/50",
        queued: "bg-yellow-500/20 text-yellow-400 border-yellow-500/50",
    };

    return (
        <span className={`px-2 py-1 rounded-full text-xs font-bold border ${styles[status as keyof typeof styles] || styles.queued} flex items-center justify-center w-fit uppercase tracking-wider`}>
            {status}
        </span>
    );
}

export default function TaskTable() {
    const { user } = useUser();
    const userId = user?.id;

    // Use "skip" if no user yet to avoid fetching for "demo_user" randomly or null
    const tasks = useQuery(api.tasks.listByUser, userId ? { userId } : "skip");

    if (!tasks) {
        return (
            <Card className="bg-[var(--bg-card)] border-[var(--border)] overflow-hidden h-40 flex items-center justify-center">
                <Loader2 className="animate-spin text-[var(--coral)]" />
            </Card>
        );
    }

    return (
        <Card className="bg-[var(--bg-card)] border-[var(--border)] overflow-hidden col-span-3 md:w-full max-w-[91vw]">
            <div className="p-6 border-b border-[var(--border)] flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <FileText className="text-[var(--coral)]" />
                    <h2 className="text-xl font-[family-name:var(--font-heading)] font-bold text-white">Recent Tasks</h2>
                </div>
                <div className="flex gap-2">
                    <Link href="/dashboard/submit">
                        <button className="bg-[var(--coral)] text-black font-bold px-3 py-1.5 rounded-lg text-sm flex items-center gap-2 hover:bg-[#E87060] transition-colors shadow-[0_0_10px_rgba(224,90,71,0.2)]">
                            + New Task
                        </button>
                    </Link>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-[#0E0F11] text-[var(--text-secondary)] text-xs uppercase tracking-wider font-semibold">
                        <tr>
                            <th className="px-6 py-4">Task ID</th>
                            <th className="px-6 py-4">Name</th>
                            <th className="px-6 py-4">Type</th>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4">Submitted</th>
                            <th className="px-6 py-4">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] text-sm text-[var(--text-primary)]">
                        {tasks.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="px-6 py-8 text-center text-[var(--text-muted)]">
                                    No tasks found. Submit one above!
                                </td>
                            </tr>
                        ) : (
                            tasks.map((task: any) => (
                                <tr key={task._id} className="hover:bg-white/5 transition-colors group">
                                    <td className="px-6 py-4 font-mono text-[var(--text-secondary)] group-hover:text-[var(--coral)]">{task.taskId}</td>
                                    <td className="px-6 py-4 font-medium">
                                        {task.name}
                                        {task.errorMessage && (
                                            <div className="text-xs text-red-400 mt-1 max-w-xs truncate" title={task.errorMessage}>
                                                Error: {task.errorMessage}
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-[var(--text-secondary)]">{task.type}</td>
                                    <td className="px-6 py-4"><StatusBadge status={task.status} /></td>
                                    <td className="px-6 py-4 text-[var(--text-secondary)]">
                                        {new Date(task.submittedAt).toLocaleTimeString()}
                                    </td>
                                    <td className="px-6 py-4">
                                        <Link href={`/dashboard/results/${task._id}`}>
                                            <button className="text-[var(--text-secondary)] hover:text-[var(--coral)] transition-colors flex items-center gap-2 text-sm font-medium">
                                                <Eye size={16} />
                                                View Results
                                            </button>
                                        </Link>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </Card>
    );
}
