"use client";

import { Card } from "@/components/ui/Card";
import { Filter, Search, MoreHorizontal, Loader2 } from "lucide-react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useState } from "react";
import Link from "next/link";
import type { Doc } from "../../../convex/_generated/dataModel";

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

export default function AdminTaskTable() {
    const tasks = useQuery(api.tasks.listAll);
    const [searchTerm, setSearchTerm] = useState("");

    if (!tasks) {
        return (
            <Card className="bg-[#161719] border-[var(--border)] p-12 flex items-center justify-center">
                <Loader2 className="animate-spin text-[var(--coral)]" />
            </Card>
        );
    }

    const filteredTasks = tasks.filter(t =>
        t.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.taskId.toString().includes(searchTerm)
    );

    return (
        <Card className="bg-[#161719] border-[var(--border)] overflow-hidden">
            <div className="p-6 border-b border-[var(--border)] flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-xl font-[family-name:var(--font-heading)] font-bold text-white">Global Task Queue</h2>
                    <p className="text-sm text-[var(--text-secondary)]">Manage all student submissions.</p>
                </div>

                <div className="flex gap-2">
                    <Link href="/dashboard/submit">
                        <button className="bg-[var(--coral)] text-black font-bold px-3 py-1.5 rounded-lg text-sm flex items-center gap-2 hover:bg-[#E87060] transition-colors shadow-[0_0_10px_rgba(224,90,71,0.2)]">
                            + New Task
                        </button>
                    </Link>
                    <button className="bg-white/5 border border-[var(--border)] px-3 py-1.5 rounded-lg text-sm text-white flex items-center gap-2 hover:bg-white/10 transition-colors">
                        <Filter size={14} /> Filter
                    </button>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" size={14} />
                        <input
                            type="text"
                            placeholder="Search tasks or users..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="bg-[#0E0F11] border border-[var(--border)] rounded-lg pl-9 pr-3 py-1.5 text-sm text-white focus:outline-none focus:border-[var(--coral)]"
                        />
                    </div>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-[#0E0F11] text-[var(--text-secondary)] text-xs uppercase tracking-wider font-semibold">
                        <tr>
                            <th className="px-6 py-4">Task ID</th>
                            <th className="px-6 py-4">User</th>
                            <th className="px-6 py-4">Name</th>
                            <th className="px-6 py-4">Type</th>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4">Priority</th>
                            <th className="px-6 py-4">Worker</th>
                            <th className="px-6 py-4">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] text-sm text-[var(--text-primary)]">
                        {filteredTasks.length === 0 ? (
                            <tr>
                                <td colSpan={8} className="px-6 py-8 text-center text-[var(--text-muted)]">
                                    No tasks found.
                                </td>
                            </tr>
                        ) : (
                            filteredTasks.map((task: Doc<"tasks">) => (
                                    <tr key={task._id} className="hover:bg-white/5 transition-colors group">
                                        <td className="px-6 py-4 font-mono text-[var(--text-secondary)] group-hover:text-[var(--coral)]">{task.taskId}</td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 text-[10px] flex items-center justify-center font-bold text-white uppercase">
                                                    {(task.userId || "U").substring(0, 2)}
                                                </div>
                                                <span className="truncate max-w-[150px]">{task.userId || "Unknown"}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 font-medium">{task.name}</td>
                                        <td className="px-6 py-4 text-[var(--text-secondary)]">{task.type}</td>
                                        <td className="px-6 py-4"><StatusBadge status={task.status} /></td>
                                        <td className="px-6 py-4">
                                            <span className={`text-xs font-bold uppercase ${task.priority === 1 ? 'text-[var(--text-secondary)]' : 'text-[var(--coral)]'}`}>
                                                {task.priority === 1 ? 'Normal' : 'High'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-[var(--text-secondary)] font-mono text-xs">{task.workerId ? `Worker-${task.workerId}` : "-"}</td>
                                        <td className="px-6 py-4">
                                            <button className="p-1 hover:bg-white/10 rounded">
                                                <MoreHorizontal size={16} className="text-[var(--text-secondary)]" />
                                            </button>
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
