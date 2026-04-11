import { v } from "convex/values";
import { query } from "./_generated/server";

export const getSystemThroughput = query({
    handler: async (ctx) => {
        const now = Date.now();
        const data = [];
        
        // Fetch tasks from the last 24 hours
        const twentyFourHoursAgo = now - 24 * 3600000;
        const tasks = await ctx.db
            .query("tasks")
            .withIndex("by_submitted", (q) => q.gte("submittedAt", twentyFourHoursAgo))
            .collect();

        for (let i = 23; i >= 0; i--) {
            const hourStart = now - i * 3600000;
            const hourDate = new Date(hourStart);
            const hourEnd = hourStart + 3600000;
            
            const count = tasks.filter(t => t.submittedAt >= hourStart && t.submittedAt < hourEnd).length;
            
            data.push({
                time: `${hourDate.getHours()}:00`,
                tasks: count
            });
        }
        return data;
    },
});

export const getDashboardStats = query({
    args: { userId: v.optional(v.string()) },
    handler: async (ctx, args) => {
        let tasks;
        if (args.userId) {
            tasks = await ctx.db
                .query("tasks")
                .withIndex("by_user", (q) => q.eq("userId", args.userId!))
                .collect();
        } else {
            tasks = await ctx.db.query("tasks").collect();
        }
        const totalTasks = tasks.length;
        const completedTasks = tasks.filter(t => t.status === "completed").length;
        const queuedTasks = tasks.filter(t => t.status === "queued" || t.status === "assigned" || t.status === "executing").length;
        const failedTasks = tasks.filter(t => t.status === "failed" || t.status === "timeout").length;

        const activeWorkers = (await ctx.db.query("workers").collect()).filter(w => w.status !== "offline").length;

        const completedTasksWithTime = tasks.filter(t => t.status === "completed" && t.executionTime !== undefined);
        const avgExecutionTime = completedTasksWithTime.length > 0
            ? completedTasksWithTime.reduce((acc, t) => acc + (t.executionTime || 0), 0) / completedTasksWithTime.length
            : 0;

        const avgCpu = tasks.length > 0
            ? tasks.reduce((acc, t) => acc + (t.cpuCores || 0), 0) / tasks.length
            : 0;

        const avgMem = tasks.length > 0
            ? tasks.reduce((acc, t) => acc + (t.memoryMb || 0), 0) / tasks.length
            : 0;

        return {
            totalTasks,
            completedTasks,
            queuedTasks,
            failedTasks,
            activeWorkers,
            avgExecutionTime,
            avgCpu,
            avgMem
        };
    },
});

export const getTaskVolume = query({
    args: { userId: v.optional(v.string()), range: v.optional(v.string()) },
    handler: async (ctx, args) => {
        const now = Date.now();
        const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
        const volume = [];
        
        const rangeDays = args.range === "30d" ? 30 : 7;
        const timeAgo = now - rangeDays * 86400000;
        
        // Fetch tasks from the specified range
        let tasks;
        if (args.userId) {
            tasks = await ctx.db
                .query("tasks")
                .withIndex("by_user", (q) => q.eq("userId", args.userId!))
                .collect();
            tasks = tasks.filter(t => t.submittedAt >= timeAgo);
        } else {
            tasks = await ctx.db
                .query("tasks")
                .withIndex("by_submitted", (q) => q.gte("submittedAt", timeAgo))
                .collect();
        }

        for (let i = rangeDays - 1; i >= 0; i--) {
            const dayStart = now - i * 86400000;
            const dayDate = new Date(dayStart);
            const startOfDay = new Date(dayDate.getFullYear(), dayDate.getMonth(), dayDate.getDate()).getTime();
            const endOfDay = startOfDay + 86400000;
            
            const count = tasks.filter(t => t.submittedAt >= startOfDay && t.submittedAt < endOfDay).length;
            
            volume.push({
                name: rangeDays === 30 ? `${dayDate.getDate()}/${dayDate.getMonth() + 1}` : days[dayDate.getDay()],
                tasks: count
            });
        }
        return volume;
    },
});

export const getWorkerCapacity = query({
    handler: async (ctx) => {
        const workers = await ctx.db.query("workers").collect();
        
        // Since we don't have historical data, show current load of active workers
        if (workers.length === 0) return [];
        
        return workers.map((w) => ({
            name: w.hostname.split('-').pop() || w.hostname,
            capacity: Math.floor(w.cpuUsagePercent)
        }));
    },
});

export const getWorkerReliability = query({
    handler: async (ctx) => {
        const workers = await ctx.db.query("workers").collect();
        const tasks = await ctx.db.query("tasks").collect();
        
        return workers.map(w => {
            const workerTasks = tasks.filter(t => t.workerId === w.workerId);
            const completed = workerTasks.filter(t => t.status === "completed").length;
            const failed = workerTasks.filter(t => t.status === "failed" || t.status === "timeout").length;
            const total = completed + failed;
            
            return {
                name: w.hostname,
                reliability: total > 0 ? Math.floor((completed / total) * 100) : 100,
                tasks: workerTasks.length
            };
        });
    }
});
