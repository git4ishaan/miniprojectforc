"use client";

import { Card } from "@/components/ui/Card";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Loader2, Crown, Trophy, Medal } from "lucide-react";

export default function UserLeaderboard() {
    const users = useQuery(api.users.list);

    // Sort by task count desc
    const sortedUsers = users?.slice().sort((a, b) => b.taskCount - a.taskCount).slice(0, 5);

    return (
        <Card className="bg-[#161719] border border-[var(--border)] relative overflow-hidden h-[350px]">
            <div className="p-6 h-full flex flex-col">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2">Top Users</h3>
                <p className="text-xs text-[var(--text-secondary)] mb-4">Highest active users by task submission volume.</p>

                {users === undefined ? (
                    <div className="flex-1 flex items-center justify-center">
                        <Loader2 className="animate-spin text-[var(--coral)]" />
                    </div>
                ) : (
                    <div className="flex-1 space-y-3 overflow-y-auto pr-2">
                        {sortedUsers?.map((user, index) => (
                            <div key={user._id} className="flex items-center gap-4 p-3 rounded-lg bg-white/5 border border-white/5 hover:bg-white/10 transition-colors">
                                <div className="flex-shrink-0 w-8 flex justify-center text-lg font-bold">
                                    {index === 0 ? <Crown size={20} className="text-yellow-400" /> :
                                        index === 1 ? <Trophy size={18} className="text-gray-300" /> :
                                            index === 2 ? <Medal size={18} className="text-amber-600" /> :
                                                <span className="text-[var(--text-secondary)] text-sm">{index + 1}</span>}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="text-sm font-bold text-white truncate">{user.name}</div>
                                    <div className="text-xs text-[var(--text-secondary)] truncate">{user.email}</div>
                                </div>
                                <div className="text-right">
                                    <div className="text-sm font-mono font-bold text-[var(--teal)]">{user.taskCount}</div>
                                    <div className="text-[10px] text-[var(--text-secondary)] uppercase">Tasks</div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </Card>
    );
}
