"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import WorkerCard from "./WorkerCard";
import { Loader2 } from "lucide-react";

export default function WorkerList({ readonly = false }: { readonly?: boolean }) {
    const workers = useQuery(api.workers.list);

    if (!workers) {
        return (
            <div className="flex items-center justify-center p-12">
                <Loader2 className="animate-spin text-[var(--coral)]" />
            </div>
        );
    }

    if (workers.length === 0) {
        return (
            <div className="text-center text-[var(--text-secondary)] p-12">
                No workers connected. Start a worker node to see it here.
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {workers.map((worker) => (
                <WorkerCard
                    key={worker._id}
                    worker={{
                        id: worker.workerId,
                        hostname: worker.hostname,
                        status: worker.status as "idle" | "executing" | "offline",
                        cpu: worker.cpuUsagePercent,
                        memory: worker.memoryUsedMb,
                        task: worker.currentTaskId
                    }}
                    readonly={readonly}
                />
            ))}
        </div>
    );
}
