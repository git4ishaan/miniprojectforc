"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Server, Monitor } from "lucide-react";
import { cn } from "@/lib/utils";
import { UserButton } from "@clerk/nextjs";
import Image from "next/image";

const COORDINATOR_NAV_ITEMS = [
    { icon: Home, label: "Overview", href: "/coordinator" },
    { icon: Server, label: "Workers", href: "/coordinator/workers" },
];

export default function CoordinatorSidebar() {
    const pathname = usePathname();

    return (
        <aside className="fixed left-0 top-0 h-screen w-20 flex flex-col items-center py-6 bg-[#0E0F11] border-r border-[var(--border)] z-50">
            {/* Coordinator Badge */}
            <div className="mb-8 w-10 h-10 rounded-xl bg-[var(--teal)] text-black flex items-center justify-center font-bold text-sm tracking-tighter shadow-[0_0_15px_rgba(45,212,191,0.3)]">
                <Image src="/favicon.svg" alt="CDCS" width={20} height={20} className="w-full h-full object-contain rounded-md" unoptimized />
            </div>

            {/* Navigation */}
            <nav className="flex-1 flex flex-col gap-4 w-full px-2">
                {COORDINATOR_NAV_ITEMS.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "w-full aspect-square flex flex-col items-center justify-center rounded-2xl transition-all duration-200 group relative",
                                isActive
                                    ? "bg-[var(--teal)] text-black shadow-[0_0_15px_rgba(45,212,191,0.3)]"
                                    : "text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-card-hover)]"
                            )}
                        >
                            <item.icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                            <span className="absolute left-16 bg-black px-2 py-1 rounded text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none border border-[var(--border)] z-50">
                                {item.label}
                            </span>
                        </Link>
                    );
                })}
            </nav>

            {/* User */}
            <div className="mt-auto px-2 w-full flex flex-col items-center gap-4">
                <UserButton afterSignOutUrl="/" appearance={{
                    elements: {
                        avatarBox: "w-10 h-10 ring-2 ring-[var(--teal)]"
                    }
                }} />
                <div className="w-8 h-8 rounded-full overflow-hidden border border-[var(--border)] bg-[#1D1E20] flex items-center justify-center text-[var(--text-secondary)]" title="Coordinator Access">
                    <Monitor size={16} />
                </div>
            </div>
        </aside>
    );
}
