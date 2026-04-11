"use client";

import { useUser } from "@clerk/nextjs";
import { useMutation } from "convex/react";
import { useEffect, useRef } from "react";
import { api } from "../../convex/_generated/api";

export default function UserSync() {
    const { user, isLoaded } = useUser();
    const storeUser = useMutation(api.users.store);
    const isSynced = useRef(false);

    useEffect(() => {
        if (!isLoaded || !user) return;

        // Prevent multiple syncs in the same session if possible, though idempotency is handled in backend
        if (isSynced.current) return;

        const syncUser = async () => {
            try {
                await storeUser({
                    userId: user.id,
                    email: user.primaryEmailAddress?.emailAddress || "",
                    name: user.fullName || user.username || "Anonymous",
                });
                isSynced.current = true;
            } catch (error) {
                console.error("Failed to sync user:", error);
            }
        };

        syncUser();
    }, [user, isLoaded, storeUser]);

    return null;
}
