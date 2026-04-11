"use client";

import { useUser, useClerk } from "@clerk/nextjs";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

export default function DomainGate({ children }: { children: React.ReactNode }) {
    const { user, isLoaded } = useUser();
    const { signOut } = useClerk();

    useEffect(() => {
        if (isLoaded && user) {
            const email = user.primaryEmailAddress?.emailAddress;
            if (email && !email.endsWith("@mitwpu.edu.in")) {
                // signOut(); // Optional: Auto sign-out
            }
        }
    }, [isLoaded, user, signOut]);

    if (!isLoaded) {
        return (
            <div className="h-screen w-full flex items-center justify-center bg-[var(--bg-base)]">
                <Loader2 className="animate-spin text-[var(--coral)]" />
            </div>
        );
    }



    return <>{children}</>;
}
