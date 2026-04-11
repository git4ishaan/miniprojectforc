"use client";

import SystemHealthBar from "@/components/admin/SystemHealthBar";
import SystemThroughputChart from "@/components/admin/SystemThroughputChart";
import AlertCard from "@/components/dashboard/AlertCard";
import WorkerCapacityCard from "@/components/dashboard/WorkerCapacityCard";
import TaskVolumeCard from "@/components/dashboard/TaskVolumeCard";
import AdminTaskTable from "@/components/admin/AdminTaskTable";

export default function AdminPage() {
    return (
        <div>
            <SystemHealthBar />

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 auto-rows-[minmax(0,auto)]">
                {/* Admin sees Task Volume too */}
                <div className="col-span-1 md:col-span-2">
                    <TaskVolumeCard title="Global Task Volume" />
                </div>

                <div className="col-span-1 flex flex-col gap-6 h-full">
                    <AlertCard />
                    <div className="flex-1">
                        <WorkerCapacityCard />
                    </div>
                </div>

                {/* Admin Exclusive: Throughput */}
                {/* 
                  Admin Dashboard Simplified:
                  - Removed Throughput Chart (Moved to Analytics)
                */}

                {/* Task Management */}
                <div className="col-span-1 md:col-span-2 xl:col-span-3">
                    <AdminTaskTable />
                </div>
            </div>
        </div>
    );
}
