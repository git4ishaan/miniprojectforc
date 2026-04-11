"use client";

import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminTopBar from "@/components/admin/AdminTopBar";
import { useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { user, isLoaded: isClerkLoaded } = useUser();
    const router = useRouter();

    const convexUser = useQuery(api.users.get,
        user?.id ? { userId: user.id } : "skip"
    );

    const isLoading = !isClerkLoaded || convexUser === undefined;
    const isAdmin = convexUser?.role === "admin";

    useEffect(() => {
        if (!isLoading && !isAdmin) {
            router.push("/dashboard");
        }
    }, [isLoading, isAdmin, router]);

    if (isLoading) {
        return (
            <div className="min-h-screen bg-[var(--bg-base)] flex items-center justify-center text-[var(--text-primary)]">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-8 h-8 animate-spin text-[var(--coral)]" />
                    <p className="text-[var(--text-secondary)]">Verifying privileges...</p>
                </div>
            </div>
        );
    }

    if (!isAdmin) {
        return null; // Will redirect via useEffect
    }

    return (
        <div className="min-h-screen bg-[var(--bg-base)] flex text-[var(--text-primary)]">
            {/* Sidebar - Fixed width 80px (w-20) */}
            <AdminSidebar />

            {/* Main Content - Offset by sidebar width */}
            <div className="flex-1 flex flex-col ml-20 bg-[var(--bg-base)]">
                <AdminTopBar />

                <main className="flex-1 p-8 overflow-y-auto">
                    {children}
                </main>
            </div>
        </div>
    );
}
