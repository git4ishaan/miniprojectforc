"use client";

import { Card } from "@/components/ui/Card";

export default function AdminSettingsPage() {
    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-[family-name:var(--font-heading)] font-bold">System Settings</h1>
            <p className="text-[var(--text-secondary)]">Configure network parameters and system defaults.</p>

            <Card className="bg-[#161719] border border-[var(--border)] p-8 text-center text-[var(--text-secondary)]">
                <p>System configuration coming soon.</p>
            </Card>
        </div>
    );
}
