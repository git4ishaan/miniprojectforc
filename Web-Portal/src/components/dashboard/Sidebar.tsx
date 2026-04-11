"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    Home,
    BarChart2,
    Box,
    Server,
    Map,
    Settings,
    LogOut
} from "lucide-react";
import { cn } from "@/lib/utils";
import { UserButton } from "@clerk/nextjs";
import Image from "next/image";

const NAV_ITEMS = [
    { icon: Home, label: "Overview", href: "/dashboard" },
    { icon: BarChart2, label: "Analytics", href: "/dashboard/analytics" }, // Placeholder route
    { icon: Box, label: "Tasks", href: "/dashboard/tasks" },
    { icon: Server, label: "Workers", href: "/dashboard/workers" }, // Read-only for student
    { icon: Settings, label: "Settings", href: "/dashboard/settings" },
];

export default function Sidebar() {
    const pathname = usePathname();

    return (
        <aside className="fixed bottom-0 left-0 w-full h-16 md:h-screen md:w-20 md:top-0 md:flex-col flex flex-row items-center justify-around md:justify-start md:py-6 bg-[var(--bg-card)] border-t md:border-t-0 md:border-r border-[var(--border)] z-50">
            {/* Brand Logo - Desktop Only */}
            <div className="hidden md:flex mb-8 w-10 h-10 rounded-xl">
                <Image src="/favicon.svg" alt="CDCS" width={40} height={40} className="rounded-md" unoptimized />
            </div>

            {/* Navigation */}
            <nav className="flex md:flex-col flex-row gap-1 md:gap-4 w-full px-2 md:px-2 justify-around md:justify-start h-full md:h-auto items-center">
                {NAV_ITEMS.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "md:w-full w-auto aspect-square md:aspect-square h-full md:h-auto flex flex-col items-center justify-center rounded-2xl transition-all duration-200 group relative p-2 md:p-0",
                                isActive
                                    ? "md:bg-[var(--teal)] md:text-[var(--teal-dark)] text-[var(--teal)] md:shadow-[0_0_15px_rgba(184,221,232,0.3)]"
                                    : "text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-card-hover)]"
                            )}
                        >
                            <item.icon size={20} strokeWidth={isActive ? 2.5 : 2} />

                            {/* Tooltip - Desktop Only */}
                            <span className="hidden md:block absolute left-16 bg-black px-2 py-1 rounded text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none border border-[var(--border)]">
                                {item.label}
                            </span>
                        </Link>
                    );
                })}
            </nav>

            {/* Logout - Desktop Only (or maybe hidden on mobile for now) */}
            <div className="hidden md:flex mt-auto px-2 w-full flex-col items-center">

                <div className="mt-4 flex items-center justify-center">
                    <UserButton afterSignOutUrl="/" appearance={{
                        elements: {
                            avatarBox: "w-8 h-8"
                        }
                    }} />
                </div>
            </div>
        </aside>
    );
}
