"use client";

import { useUser } from "@clerk/nextjs";
import { Monitor } from "lucide-react";

export default function CoordinatorTopBar() {
    const { user } = useUser();

    return (
        <header className="h-16 border-b border-[var(--border)] flex items-center justify-between px-8 bg-[var(--bg-card)]">
            <div className="flex items-center gap-3">
                <Monitor size={20} className="text-[var(--teal)]" />
                <h2 className="text-lg font-semibold font-[family-name:var(--font-heading)]">
                    Coordinator Panel
                </h2>
            </div>

            <div className="flex items-center gap-4">
                <span className="text-sm text-[var(--text-secondary)]">
                    {user?.primaryEmailAddress?.emailAddress}
                </span>
            </div>
        </header>
    );
}
