"use client";

import { Bell, Search, ShieldCheck, ChevronDown } from "lucide-react";
import { usePathname } from "next/navigation";
import { getBreadcrumbs } from "@/lib/breadcrumbs";

export default function AdminTopBar() {
    const pathname = usePathname();
    const breadcrumbs = getBreadcrumbs(pathname);

    return (
        <header className="h-20 w-full flex items-center justify-between px-8 border-b border-transparent">
            {/* Breadcrumb / Title */}
            <div className="flex items-center gap-2 text-[var(--text-secondary)] font-[family-name:var(--font-heading)]">
                {breadcrumbs.map((item, index) => (
                    <div key={index} className="flex items-center gap-2">
                        <span className={item.isLast ? "text-white" : "text-[var(--text-muted)]"}>
                            {item.label}
                        </span>
                        {!item.isLast && <span>/</span>}
                    </div>
                ))}
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-4">
                {/* Admin Badge */}
                <div className="flex items-center gap-2 bg-[var(--bg-card)] text-white px-4 py-2 rounded-full font-medium text-sm border border-[var(--border)]">
                    <div className="p-1 rounded bg-[var(--coral)]/20 text-[var(--coral)]">
                        <ShieldCheck size={14} />
                    </div>
                    <span>System Administrator</span>
                </div>
            </div>
        </header>
    );
}
