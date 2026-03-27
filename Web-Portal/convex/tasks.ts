import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

function newTaskId() {
    return `task_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export const listByUser = query({
    args: { userId: v.string() },
    handler: async (ctx, args) => {
        const rows = await ctx.db
            .query("tasks")
            .withIndex("by_user", (q) => q.eq("userId", args.userId))
            .collect();
        return rows.sort((a, b) => b.submittedAt - a.submittedAt);
    },
});

export const listAll = query({
    handler: async (ctx) => {
        const rows = await ctx.db.query("tasks").collect();
        return rows.sort((a, b) => b.submittedAt - a.submittedAt);
    },
});

export const get = query({
    args: { id: v.id("tasks") },
    handler: async (ctx, args) => {
        return await ctx.db.get(args.id);
    },
});

export const submit = mutation({
    args: {
        name: v.string(),
        type: v.string(),
        taskType: v.optional(
            v.union(v.literal("python"), v.literal("ml_training"), v.literal("data_analysis"))
        ),
        priority: v.number(),
        fileStorageId: v.string(),
        datasetStorageId: v.optional(v.string()),
        datasetUrl: v.optional(v.string()),
        requirementsStorageId: v.optional(v.string()),
        requiresGpu: v.boolean(),
        gpuMemoryMb: v.number(),
        cpuCores: v.number(),
        memoryMb: v.number(),
        maxExecutionTime: v.number(),
        userId: v.string(),
    },
    handler: async (ctx, args) => {
        const taskId = newTaskId();
        return await ctx.db.insert("tasks", {
            taskId,
            userId: args.userId,
            name: args.name,
            type: args.type,
            taskType: args.taskType,
            requiresGpu: args.requiresGpu,
            gpuMemoryMb: args.gpuMemoryMb,
            datasetStorageId: args.datasetStorageId,
            requirementsStorageId: args.requirementsStorageId,
            datasetUrl: args.datasetUrl,
            status: "queued",
            priority: args.priority,
            fileStorageId: args.fileStorageId,
            submittedAt: Date.now(),
            cpuCores: args.cpuCores,
            memoryMb: args.memoryMb,
            maxExecutionTime: args.maxExecutionTime,
            retryCount: 0,
        });
    },
});
