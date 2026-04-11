"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Card } from "@/components/ui/Card";
import { Loader2 } from "lucide-react";

export default function UserTable() {
    const users = useQuery(api.users.list);

    if (!users) {
        return (
            <div className="flex items-center justify-center p-12">
                <Loader2 className="animate-spin text-[var(--coral)]" />
            </div>
        );
    }

    return (
        <Card className="bg-[#161719] border-[var(--border)] overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-[#0E0F11] text-[var(--text-secondary)] text-xs uppercase tracking-wider font-semibold">
                        <tr>
                            <th className="px-6 py-4">Name</th>
                            <th className="px-6 py-4">Email</th>
                            <th className="px-6 py-4">Role</th>
                            <th className="px-6 py-4">Task Count</th>
                            <th className="px-6 py-4">Quota</th>
                            <th className="px-6 py-4">Joined</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] text-sm text-[var(--text-primary)]">
                        {users.map((user) => (
                            <tr key={user._id} className="hover:bg-white/5 transition-colors">
                                <td className="px-6 py-4 font-medium">{user.name}</td>
                                <td className="px-6 py-4 text-[var(--text-secondary)]">{user.email}</td>
                                <td className="px-6 py-4">
                                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold uppercase ${user.role === 'admin' ? 'bg-purple-500/20 text-purple-400' : 'bg-blue-500/20 text-blue-400'}`}>
                                        {user.role}
                                    </span>
                                </td>
                                <td className="px-6 py-4 font-mono">{user.taskCount}</td>
                                <td className="px-6 py-4 font-mono">{user.quota}</td>
                                <td className="px-6 py-4 text-[var(--text-secondary)]">{new Date(user.createdAt).toLocaleDateString()}</td>
                            </tr>
                        ))}
                        {users.length === 0 && (
                            <tr>
                                <td colSpan={6} className="px-6 py-8 text-center text-[var(--text-muted)]">No users found.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </Card>
    );
}
