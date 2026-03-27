"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Card } from "@/components/ui/Card";
import { Loader2 } from "lucide-react";

export default function UserTable() {
    const users = useQuery(api.users.list);
    const setRole = useMutation(api.users.setRole);

    if (!users) {
        return (
            <div className="flex items-center justify-center p-12">
                <Loader2 className="animate-spin text-[var(--coral)]" />
            </div>
        );
    }

    const handleRoleChange = async (userId: string, newRole: "student" | "coordinator" | "admin") => {
        try {
            await setRole({ targetUserId: userId, role: newRole });
        } catch (err) {
            console.error("Failed to set role:", err);
        }
    };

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
                                    <select
                                        value={user.role}
                                        onChange={(e) => handleRoleChange(user.userId, e.target.value as "student" | "coordinator" | "admin")}
                                        className="bg-[#0E0F11] border border-[var(--border)] rounded-lg px-3 py-1.5 text-xs font-semibold uppercase appearance-none cursor-pointer hover:border-[var(--coral)] transition-colors focus:outline-none focus:ring-1 focus:ring-[var(--coral)]"
                                        style={{
                                            color: user.role === "admin"
                                                ? "rgb(192, 132, 252)"
                                                : user.role === "coordinator"
                                                ? "rgb(45, 212, 191)"
                                                : "rgb(96, 165, 250)"
                                        }}
                                    >
                                        <option value="student">Student</option>
                                        <option value="coordinator">Coordinator</option>
                                        <option value="admin">Admin</option>
                                    </select>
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
