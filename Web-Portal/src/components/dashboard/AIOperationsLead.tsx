"use client";

import { Card } from "@/components/ui/Card";
import { ArrowUpRight, Mic, Plus } from "lucide-react";

export default function AIOperationsLead() {
    return (
        <Card className="bg-[var(--bg-card)] text-white border-[var(--border)] relative overflow-hidden flex flex-col h-full">
            {/* Header */}
            <div className="p-4 flex items-center justify-between border-b border-[var(--border)]">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full overflow-hidden border border-white/10">
                        <img
                            src="https://api.dicebear.com/7.x/notionists/svg?seed=Hanna"
                            alt="AI Agent"
                            className="w-full h-full object-cover bg-indigo-500"
                        />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold uppercase tracking-wide">AI Operations Lead</h3>
                    </div>
                </div>
                <button className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors">
                    <ArrowUpRight size={16} />
                </button>
            </div>

            {/* Chat Content */}
            <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                <div className="bg-[#1D1E20] p-4 rounded-xl rounded-tl-none border border-white/5 relative">
                    <div className="absolute -top-2 left-0 w-3 h-3 bg-[#1D1E20] [clip-path:polygon(100%_0,0_100%,100%_100%)]"></div> {/* Bubble tail fix or just simple look */}

                    <p className="text-sm text-gray-300 leading-relaxed">
                        <span className="text-white font-medium">Hi, Hanna,</span><br />
                        The <span className="text-white font-medium border-b border-white/20">Daily Grind</span> shows strong revenue, but two flags need attention: AOV is dipping and Labor Cost is <span className="text-[#F59E0B]">28%</span>. Let's initiate the optimization strategy.
                    </p>
                </div>

                {/* Quick Actions */}
                <div className="flex gap-2 flex-wrap">
                    <button className="flex items-center gap-2 px-3 py-1.5 bg-[#B8DDE8] text-[#2A4A55] rounded-full text-xs font-bold hover:bg-[#A8D5E2] transition-colors">
                        Hi! 🔍 Show labor cost
                    </button>
                    <button className="flex items-center gap-2 px-3 py-1.5 bg-white/10 text-white rounded-full text-xs font-bold hover:bg-white/20 transition-colors border border-white/10">
                        📅 Initiate strategy planning
                    </button>
                </div>
            </div>

            {/* Input Area */}
            <div className="p-4 mt-auto border-t border-[var(--border)] bg-[#0E0F11]">
                <div className="flex items-center gap-3 bg-[#161719] rounded-full px-4 py-2 border border-white/5">
                    <button className="w-6 h-6 rounded-full bg-[#E05A47] flex items-center justify-center text-black hover:bg-[#E87060] transition-colors">
                        <Plus size={14} strokeWidth={3} />
                    </button>
                    <input
                        type="text"
                        placeholder="Ask something or choose to start"
                        className="flex-1 bg-transparent border-none outline-none text-sm text-gray-400 placeholder-gray-600 font-mono"
                    />
                    <Mic size={16} className="text-gray-500 cursor-pointer hover:text-white" />
                    <div className="flex gap-0.5 items-end h-3">
                        <span className="w-0.5 h-1 bg-gray-500 rounded-full animate-pulse"></span>
                        <span className="w-0.5 h-2 bg-gray-500 rounded-full animate-pulse delay-75"></span>
                        <span className="w-0.5 h-3 bg-gray-500 rounded-full animate-pulse delay-150"></span>
                        <span className="w-0.5 h-1 bg-gray-500 rounded-full animate-pulse delay-100"></span>
                    </div>
                </div>
            </div>
        </Card>
    );
}
