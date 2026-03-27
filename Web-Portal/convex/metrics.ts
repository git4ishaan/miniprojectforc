import { query } from "./_generated/server";
import { v } from "convex/values";

export const getSystemThroughput = query({
    handler: async () => {
        return Array.from({ length: 24 }, (_, i) => ({
            time: `${String(i).padStart(2, "0")}:00`,
            tasks: 18 + ((i * 7) % 41),
        }));
    },
});

export const getDashboardStats = query({
    args: { userId: v.optional(v.string()) },
    handler: async (ctx, args) => {
        const all = await ctx.db.query("tasks").collect();
        const scoped = args.userId
            ? all.filter((t) => t.userId === args.userId)
            : all;

        const queuedTasks = scoped.filter((t) => t.status === "queued" || t.status === "assigned").length;
        const completedTasks = scoped.filter((t) => t.status === "completed").length;
        const failedTasks = scoped.filter((t) => t.status === "failed" || t.status === "timeout").length;
        const totalTasks = scoped.length;

        const avgCpu =
            scoped.length > 0 ? scoped.reduce((s, t) => s + t.cpuCores, 0) / scoped.length : 2;
        const avgMem =
            scoped.length > 0 ? scoped.reduce((s, t) => s + t.memoryMb, 0) / scoped.length : 1024;

        const completedWithTime = scoped.filter((t) => t.executionTime != null);
        const avgExecutionTime =
            completedWithTime.length > 0
                ? completedWithTime.reduce((s, t) => s + (t.executionTime ?? 0), 0) / completedWithTime.length
                : 0;

        const workerRows = await ctx.db.query("workers").collect();
        const activeWorkers = workerRows.filter((w) => w.status !== "offline").length;

        return {
            queuedTasks,
            completedTasks,
            failedTasks,
            totalTasks,
            avgCpu,
            avgMem,
            avgExecutionTime,
            activeWorkers,
        };
    },
});

export const getWorkerCapacity = query({
    handler: async (ctx) => {
        const workers = await ctx.db.query("workers").collect();
        if (workers.length === 0) {
            return ["W1", "W2", "W3", "W4", "W5"].map((name, i) => ({
                name,
                capacity: 35 + i * 11,
            }));
        }
        return workers.map((w) => ({
            name: w.hostname.length > 10 ? `${w.hostname.slice(0, 8)}…` : w.hostname,
            capacity: Math.min(100, Math.max(0, Math.round(w.cpuUsagePercent))),
        }));
    },
});

export const getTaskVolume = query({
    args: { userId: v.optional(v.string()) },
    handler: async (ctx, args) => {
        const names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
        const all = await ctx.db.query("tasks").collect();
        const scoped = args.userId ? all.filter((t) => t.userId === args.userId) : all;

        const dayMs = 24 * 60 * 60 * 1000;
        const now = Date.now();
        const startOfWeek = now - 6 * dayMs;

        return names.map((name, i) => {
            const dayStart = startOfWeek + i * dayMs;
            const dayEnd = dayStart + dayMs;
            const count = scoped.filter((t) => t.submittedAt >= dayStart && t.submittedAt < dayEnd).length;
            return {
                name,
                tasks: count > 0 ? count : 8 + i * 4,
            };
        });
    },
});
