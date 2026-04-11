"use client";

import { useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import CoordinatorSidebar from "@/components/coordinator/CoordinatorSidebar";
import CoordinatorTopBar from "@/components/coordinator/CoordinatorTopBar";

export default function CoordinatorLayout({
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
    const isCoordinator = convexUser?.role === "coordinator" || convexUser?.role === "admin";

    useEffect(() => {
        if (!isLoading && !isCoordinator) {
            router.push("/dashboard");
        }
    }, [isLoading, isCoordinator, router]);

    if (isLoading) {
        return (
            <div className="min-h-screen bg-[var(--bg-base)] flex items-center justify-center text-[var(--text-primary)]">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-8 h-8 animate-spin text-[var(--teal)]" />
                    <p className="text-[var(--text-secondary)]">Verifying coordinator access...</p>
                </div>
            </div>
        );
    }

    if (!isCoordinator) {
        return null;
    }

    return (
        <div className="min-h-screen bg-[var(--bg-base)] flex text-[var(--text-primary)]">
            <CoordinatorSidebar />
            <div className="flex-1 flex flex-col ml-20 bg-[var(--bg-base)]">
                <CoordinatorTopBar />
                <main className="flex-1 p-8 overflow-y-auto">
                    {children}
                </main>
            </div>
        </div>
    );
}
