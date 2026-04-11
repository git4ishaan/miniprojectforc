"use client";

import { Card } from "@/components/ui/Card";
import { Plus, ArrowRight, Zap } from "lucide-react";
import Link from "next/link";

export default function QuickSubmitCard() {
    return (
        <Card className="bg-gradient-to-br from-[var(--coral)] to-[var(--coral-light)] border-none relative overflow-hidden h-full min-h-[140px] flex flex-col justify-between p-6 col-span-1 group cursor-pointer transition-transform hover:scale-[1.02]">
            <Link href="/dashboard/submit" className="absolute inset-0 z-20" aria-label="Submit new task" />

            <div className="flex justify-between items-start z-10">
                <div>
                    <h3 className="text-sm font-bold text-white/90 uppercase tracking-wider">New Task</h3>
                    <div className="text-3xl font-[family-name:var(--font-heading)] font-bold text-white mt-2 leading-none">
                        Submit
                    </div>
                </div>
                <div className="p-3 rounded-xl bg-white/20 text-white backdrop-blur-sm">
                    <Plus size={24} strokeWidth={3} />
                </div>
            </div>

            <div className="flex items-center gap-2 mt-4 pt-4 border-t border-white/20 z-10">
                <span className="text-xs font-medium text-white/90 flex items-center gap-1">
                    <Zap size={12} className="fill-white" />
                    Instant Allocation
                </span>
                <ArrowRight size={14} className="text-white ml-auto transform group-hover:translate-x-1 transition-transform" />
            </div>

            {/* Decorative Background Elements */}
            <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-white/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-white/20 to-transparent opacity-50 pointer-events-none blur-xl" />
        </Card>
    );
}
