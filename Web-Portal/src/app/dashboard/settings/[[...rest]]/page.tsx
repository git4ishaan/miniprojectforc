"use client";

import { UserProfile, SignOutButton } from "@clerk/nextjs";
import { Card } from "@/components/ui/Card";

export default function SettingsPage() {
    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-[family-name:var(--font-heading)] font-bold">Settings</h1>
            <p className="text-[var(--text-secondary)]">Manage your account and preferences.</p>

            <SignOutButton>
                <button className="w-full md:w-auto bg-[var(--coral)] text-white font-bold px-3 py-1.5 rounded-lg md:text-sm text-sm flex items-center justify-center hover:bg-[#E87060] transition-colors shadow-[0_0_10px_rgba(224,90,71,0.2)]">
                    Sign Out
                </button>
            </SignOutButton>

            <Card className="bg-[#161719] border border-[var(--border)] md:p-8 text-center text-[var(--text-secondary)] flex items-center justify-center">
                <UserProfile
                    path="/dashboard/settings"
                    routing="path"
                    appearance={{
                        elements: {
                            avatarBox: "w-22 h-22",
                            card: "shadow-none",
                            navbar: "hidden",
                            navbarMobileMenuButton: "hidden",
                            headerTitle: "hidden",
                            headerSubtitle: "hidden",
                        },
                    }}
                />
            </Card>
        </div>
    );
}
