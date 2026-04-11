import Sidebar from "@/components/dashboard/Sidebar";
import TopBar from "@/components/dashboard/TopBar";
import TaskStatusListener from "@/components/dashboard/TaskStatusListener";

import { NotificationProvider } from "@/context/NotificationContext";

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <NotificationProvider>
            <div className="bg-[var(--bg-base)] flex text-[var(--text-primary)]">
                <TaskStatusListener />
                {/* Sidebar - Fixed width 80px (w-20) */}
                <Sidebar />

                {/* Main Content - Offset by sidebar width on desktop, padding bottom on mobile */}
                <div className="flex-1 flex flex-col md:ml-20 ml-0 mb-16 md:mb-0 bg-[var(--bg-base)]">
                    <TopBar />

                    <main className="flex-1 p-4 md:p-8 overflow-y-auto h-screen">
                        {children}
                    </main>
                </div>
            </div>
        </NotificationProvider>
    );
}
