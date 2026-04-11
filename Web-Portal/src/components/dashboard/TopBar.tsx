"use client";

import { Bell, LucideIcon, CheckCircle, XCircle, Info, AlertTriangle, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePathname } from "next/navigation";
import { getBreadcrumbs } from "@/lib/breadcrumbs";
import Link from "next/link";
import { useNotifications, Notification } from "@/context/NotificationContext";
import { useState, useRef, useEffect } from "react";

const iconMap: Record<string, LucideIcon> = {
    success: CheckCircle,
    error: XCircle,
    info: Info,
    warning: AlertTriangle,
};

const colorMap: Record<string, string> = {
    success: "text-green-400",
    error: "text-red-400",
    info: "text-blue-400",
    warning: "text-yellow-400",
};

function timeAgo(timestamp: number): string {
    const seconds = Math.floor((Date.now() - timestamp) / 1000);
    if (seconds < 60) return "just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
}

export default function TopBar() {
    const pathname = usePathname();
    const breadcrumbs = getBreadcrumbs(pathname);
    const { notifications, unreadCount, markAsRead, markAllAsRead, clearAll } = useNotifications();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Close on click outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleNotificationClick = (id: string) => {
        markAsRead(id);
        setIsOpen(false);
    };

    return (
        <header className="h-20 w-full flex items-center justify-between px-8 border-b border-transparent relative z-40">
            {/* Breadcrumb / Title */}
            <div className="flex items-center gap-2 text-[var(--text-secondary)] font-[family-name:var(--font-heading)] md:text-sm text-xs">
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
                {/* Search - White Pill Style per PRD */}
                <Link href="/dashboard/submit">
                    <button className="bg-[var(--coral)] text-white font-bold px-3 py-1.5 rounded-lg md:text-sm text-[10px] flex items-center gap-2 hover:bg-[#E87060] transition-colors shadow-[0_0_10px_rgba(224,90,71,0.2)]">
                        + New Task
                    </button>
                </Link>

                {/* Location Selector Removed per User Request */}

                {/* Notification */}
                <div className="relative" ref={dropdownRef}>
                    <button
                        onClick={() => setIsOpen(!isOpen)}
                        className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center hover:bg-gray-200 transition-colors relative"
                    >
                        <Bell size={18} />
                        {unreadCount > 0 && (
                            <span className="absolute top-0 right-0 w-3 h-3 bg-[var(--coral)] rounded-full border-2 border-[var(--bg-base)]"></span>
                        )}
                    </button>

                    {/* Dropdown */}
                    {isOpen && (
                        <div className="absolute right-0 mt-3 w-80 md:w-96 bg-[#1A1B1E] border border-[var(--border)] rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2">
                            <div className="p-4 border-b border-[var(--border)] flex items-center justify-between bg-black/20">
                                <h3 className="font-bold text-white text-sm">Notifications</h3>
                                <div className="flex gap-2">
                                    {notifications.length > 0 && (
                                        <button
                                            onClick={clearAll}
                                            className="text-[var(--text-muted)] hover:text-white text-xs transition-colors flex items-center gap-1"
                                        >
                                            <Trash2 size={12} /> Clear
                                        </button>
                                    )}
                                    <button onClick={() => setIsOpen(false)} className="text-[var(--text-muted)] hover:text-white">
                                        <X size={16} />
                                    </button>
                                </div>
                            </div>

                            <div className="max-h-[60vh] overflow-y-auto">
                                {notifications.length === 0 ? (
                                    <div className="p-8 text-center text-[var(--text-muted)] text-sm flex flex-col items-center gap-2">
                                        <Bell size={24} className="opacity-20" />
                                        No notifications yet
                                    </div>
                                ) : (
                                    <div className="divide-y divide-[var(--border)]">
                                        {notifications.map((notification) => {
                                            const Icon = iconMap[notification.type] || Info;
                                            return (
                                                <div
                                                    key={notification.id}
                                                    className={cn(
                                                        "p-4 hover:bg-white/5 transition-colors cursor-pointer group relative",
                                                        !notification.read ? "bg-white/[0.02]" : "opacity-70"
                                                    )}
                                                >
                                                    <div className="flex gap-3">
                                                        <div className={cn("mt-1 shrink-0", colorMap[notification.type])}>
                                                            <Icon size={16} />
                                                        </div>
                                                        <div className="flex-1 space-y-1">
                                                            <div className="flex justify-between items-start">
                                                                <h4 className={cn("text-sm font-medium", !notification.read ? "text-white" : "text-[var(--text-secondary)]")}>
                                                                    {notification.title}
                                                                </h4>
                                                                {!notification.read && (
                                                                    <span className="w-2 h-2 rounded-full bg-[var(--coral)] shrink-0 mt-1.5"></span>
                                                                )}
                                                            </div>
                                                            <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                                                                {notification.message}
                                                            </p>
                                                            <div className="flex justify-between items-center pt-1">
                                                                <span className="text-[10px] text-[var(--text-muted)]">
                                                                    {timeAgo(notification.timestamp)}
                                                                </span>
                                                                {notification.link && (
                                                                    <Link
                                                                        href={notification.link}
                                                                        onClick={() => handleNotificationClick(notification.id)}
                                                                        className="text-[10px] text-[var(--coral)] hover:underline opacity-0 group-hover:opacity-100 transition-opacity"
                                                                    >
                                                                        View Details
                                                                    </Link>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {notifications.length > 0 && (
                                <div className="p-2 bg-black/20 border-t border-[var(--border)]">
                                    <button
                                        onClick={markAllAsRead}
                                        className="w-full text-center text-xs text-[var(--text-secondary)] hover:text-white py-1 transition-colors"
                                    >
                                        Mark all as read
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
