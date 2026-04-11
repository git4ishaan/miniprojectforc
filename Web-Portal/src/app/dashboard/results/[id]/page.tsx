"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";
import { Card } from "@/components/ui/Card";
import { Loader2, ArrowLeft, Download, FileText, Calendar, Clock, Cpu, HardDrive, CheckCircle, XCircle, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

function DownloadButton({ storageId, label, icon }: { storageId: string, label: string, icon?: React.ReactNode }) {
    const fileUrl = useQuery(api.files.getUrl, { storageId });

    if (!fileUrl) return <div className="h-12 bg-white/5 animate-pulse rounded-lg"></div>;

    return (
        <a
            href={fileUrl}
            download
            target="_blank"
            rel="noopener noreferrer"
            className="bg-[var(--bg-card)] border border-[var(--border)] hover:border-[var(--coral)] text-[var(--text-primary)] hover:text-white transition-all px-4 py-3 rounded-lg flex items-center justify-between group"
        >
            <span className="flex items-center gap-3 font-medium text-sm">
                <div className="p-2 bg-[var(--coral)]/10 rounded-md text-[var(--coral)]">
                    {icon || <Download size={18} />}
                </div>
                {label}
            </span>
            <Download size={16} className="text-[var(--text-muted)] group-hover:text-[var(--coral)] transition-colors" />
        </a>
    );
}

function MetricCard({ label, value, icon, subtext }: { label: string, value: string | number, icon: React.ReactNode, subtext?: string }) {
    return (
        <div className="bg-[var(--bg-card)] border border-[var(--border)] p-4 rounded-xl">
            <div className="flex items-start justify-between mb-2">
                <span className="text-[var(--text-secondary)] text-xs uppercase font-bold tracking-wider">{label}</span>
                <div className="text-[var(--coral)]">{icon}</div>
            </div>
            <div className="text-2xl font-bold text-white font-[family-name:var(--font-heading)]">{value}</div>
            {subtext && <div className="text-[var(--text-muted)] text-xs mt-1">{subtext}</div>}
        </div>
    );
}

export default function TaskResultPage() {
    const params = useParams();
    const taskId = params.id as Id<"tasks">;
    const task = useQuery(api.tasks.get, { id: taskId });

    if (task === undefined) {
        return (
            <div className="flex bg-[var(--bg-card)] h-[60vh] items-center justify-center rounded-xl border border-[var(--border)]">
                <Loader2 className="animate-spin text-[var(--coral)] w-8 h-8" />
            </div>
        );
    }

    if (task === null) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] text-[var(--text-secondary)] gap-4">
                <AlertTriangle size={48} className="text-red-500" />
                <h2 className="text-xl font-bold text-white">Task Not Found</h2>
                <p>The requested task ID does not exist or you do not have permission to view it.</p>
                <Link href="/dashboard">
                    <button className="text-[var(--coral)] hover:underline flex items-center gap-2">
                        <ArrowLeft size={16} /> Back to Dashboard
                    </button>
                </Link>
            </div>
        );
    }

    const isCompleted = task.status === "completed";
    const isFailed = task.status === "failed";

    return (
        <div className="space-y-6 max-w-5xl mx-auto pb-10">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Link href="/dashboard">
                        <button className="bg-[var(--bg-card)] border border-[var(--border)] p-2 rounded-lg hover:border-[var(--coral)] hover:text-[var(--coral)] transition-colors text-[var(--text-secondary)]">
                            <ArrowLeft size={20} />
                        </button>
                    </Link>
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold text-white font-[family-name:var(--font-heading)]">{task.name}</h1>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-bold border uppercase tracking-wider ${isCompleted ? "bg-green-500/20 text-green-400 border-green-500/50" :
                                isFailed ? "bg-red-500/20 text-red-400 border-red-500/50" :
                                    "bg-blue-500/20 text-blue-400 border-blue-500/50"
                                }`}>
                                {task.status}
                            </span>
                        </div>
                        <div className="text-[var(--text-secondary)] text-sm font-mono mt-1 opacity-70">ID: {task.taskId}</div>
                    </div>
                </div>
            </div>

            {/* Error Message */}
            {isFailed && task.errorMessage && (
                <div className="bg-red-500/10 border border-red-500/20 p-6 rounded-xl flex gap-4 items-start">
                    <XCircle className="text-red-500 shrink-0 mt-1" />
                    <div>
                        <h3 className="text-red-400 font-bold text-lg mb-1">Execution Failed</h3>
                        <p className="text-red-300/80 font-mono text-sm whitespace-pre-wrap">{task.errorMessage}</p>
                    </div>
                </div>
            )}

            {/* Layout Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                {/* Left Column: Details & Config */}
                <div className="md:col-span-2 space-y-6">

                    {/* Metrics Row */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        <MetricCard
                            label="Duration"
                            value={task.executionTime ? `${(task.executionTime / 1000).toFixed(2)}s` : "-"}
                            icon={<Clock size={16} />}
                        />
                        <MetricCard
                            label="Exit Code"
                            value={task.exitCode !== undefined ? task.exitCode : "-"}
                            icon={task.exitCode === 0 ? <CheckCircle size={16} className="text-green-500" /> : <AlertTriangle size={16} />}
                        />
                        <MetricCard
                            label="Worker"
                            value={task.workerId !== undefined ? `#${task.workerId}` : "-"}
                            icon={<Cpu size={16} />}
                        />
                    </div>

                    {/* Configuration Details */}
                    <Card className="bg-[var(--bg-card)] border-[var(--border)] p-6 space-y-4">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <FileText size={18} className="text-[var(--coral)]" />
                            Configuration
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-8 text-sm">
                            <div className="border-b border-white/5 pb-2">
                                <span className="text-[var(--text-secondary)] block text-xs uppercase font-bold mb-1">Task Type</span>
                                <span className="text-white font-medium">{task.taskType || task.type}</span>
                            </div>
                            <div className="border-b border-white/5 pb-2">
                                <span className="text-[var(--text-secondary)] block text-xs uppercase font-bold mb-1">Created At</span>
                                <span className="text-white font-medium">{new Date(task.submittedAt).toLocaleString()}</span>
                            </div>
                            <div className="border-b border-white/5 pb-2">
                                <span className="text-[var(--text-secondary)] block text-xs uppercase font-bold mb-1">Resources</span>
                                <span className="text-white font-medium">{task.cpuCores} CPU / {task.memoryMb}MB RAM</span>
                            </div>
                            <div className="border-b border-white/5 pb-2">
                                <span className="text-[var(--text-secondary)] block text-xs uppercase font-bold mb-1">GPU</span>
                                <span className="text-white font-medium">{task.requiresGpu ? `Yes (${task.gpuMemoryMb}MB)` : "No"}</span>
                            </div>
                        </div>
                    </Card>

                    {/* Logs Preview (Placeholder if we stored logs content, but likely just download) */}
                    {/* If we had logs content strings, we'd render them here. */}
                </div>

                {/* Right Column: Artifacts */}
                <div className="space-y-6">
                    <Card className="bg-[var(--bg-card)] border-[var(--border)] p-6 h-full">
                        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                            <HardDrive size={18} className="text-[var(--coral)]" />
                            Artifacts
                        </h3>

                        {!task.outputStorageId && !task.modelStorageId && !task.logsStorageId ? (
                            <div className="text-[var(--text-muted)] text-sm italic py-4 text-center border border-dashed border-[var(--border)] rounded-lg">
                                No artifacts generated.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {task.outputStorageId && (
                                    <DownloadButton
                                        storageId={task.outputStorageId}
                                        label="Standard Output"
                                        icon={<FileText size={18} />}
                                    />
                                )}
                                {task.modelStorageId && (
                                    <DownloadButton
                                        storageId={task.modelStorageId}
                                        label="Trained Model"
                                        icon={<Cpu size={18} />}
                                    />
                                )}
                                {task.logsStorageId && (
                                    <DownloadButton
                                        storageId={task.logsStorageId}
                                        label="Execution Logs"
                                        icon={<FileText size={18} />}
                                    />
                                )}
                            </div>
                        )}

                        <div className="mt-6 p-4 bg-blue-500/10 rounded-lg border border-blue-500/20 text-xs text-blue-300">
                            <p className="flex gap-2">
                                <Clock size={14} className="shrink-0 mt-0.5" />
                                Artifacts are stored securely in Convex file storage.
                            </p>
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
}
