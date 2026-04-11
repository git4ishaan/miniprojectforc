"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    Home,
    BarChart2,
    Box,
    Server,
    Settings,
    ShieldAlert,
    Users,
    Network
} from "lucide-react";
import { cn } from "@/lib/utils";
import { UserButton } from "@clerk/nextjs";
import Image from "next/image";

const ADMIN_NAV_ITEMS = [
    { icon: Home, label: "Overview", href: "/admin" },
    { icon: Network, label: "Coordinators", href: "/admin/coordinators" },
    { icon: Server, label: "Workers", href: "/admin/workers" },
    { icon: Box, label: "All Tasks", href: "/admin/tasks" },
    { icon: BarChart2, label: "Analytics", href: "/admin/analytics" },
    { icon: Users, label: "Users", href: "/admin/users" },
    { icon: Settings, label: "Settings", href: "/admin/settings" },
];

export default function AdminSidebar() {
    const pathname = usePathname();

    return (
        <aside className="fixed left-0 top-0 h-screen w-20 flex flex-col items-center py-6 bg-[#0E0F11] border-r border-[var(--border)] z-50">
            {/* Admin Logo / Badge */}
            <div className="mb-8 w-10 h-10 rounded-xl bg-[var(--coral)] text-black flex items-center justify-center font-bold text-sm tracking-tighter shadow-[0_0_15px_rgba(224,90,71,0.3)]">
                <Image src="/favicon.svg" alt="CDCS" width={20} height={20} className="w-full h-full object-contain rounded-md" unoptimized />
            </div>

            {/* Navigation */}
            <nav className="flex-1 flex flex-col gap-4 w-full px-2">
                {ADMIN_NAV_ITEMS.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "w-full aspect-square flex flex-col items-center justify-center rounded-2xl transition-all duration-200 group relative",
                                isActive
                                    ? "bg-[var(--coral)] text-black shadow-[0_0_15px_rgba(224,90,71,0.3)]"
                                    : "text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-card-hover)]"
                            )}
                        >
                            <item.icon size={20} strokeWidth={isActive ? 2.5 : 2} />

                            {/* Tooltip */}
                            <span className="absolute left-16 bg-black px-2 py-1 rounded text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none border border-[var(--border)] z-50">
                                {item.label}
                            </span>
                        </Link>
                    );
                })}
            </nav>

            {/* Logout */}
            <div className="mt-auto px-2 w-full flex flex-col items-center gap-4">
                <UserButton afterSignOutUrl="/" appearance={{
                    elements: {
                        avatarBox: "w-10 h-10 ring-2 ring-[var(--coral)]"
                    }
                }} />
                <div className="w-8 h-8 rounded-full overflow-hidden border border-[var(--border)] bg-[#1D1E20] flex items-center justify-center text-[var(--text-secondary)]" title="Admin Access">
                    <ShieldAlert size={16} />
                </div>
            </div>
        </aside>
    );
}
