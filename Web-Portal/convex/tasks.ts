import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

export const listAll = query({
    args: {},
    handler: async (ctx) => {
        return await ctx.db.query("tasks").collect();
    },
});

export const getByUserId = query({
    args: { userId: v.string() },
    handler: async (ctx, args) => {
        return await ctx.db
            .query("tasks")
            .withIndex("by_user", (q) => q.eq("userId", args.userId))
            .collect();
    },
});

export const listByStatus = query({
    args: { status: v.string() },
    handler: async (ctx, args) => {
        return await ctx.db
            .query("tasks")
            .withIndex("by_status", (q) => q.eq("status", args.status))
            .collect();
    },
});

export const listByUser = query({
    args: { userId: v.string() },
    handler: async (ctx, args) => {
        return await ctx.db
            .query("tasks")
            .withIndex("by_user", (q) => q.eq("userId", args.userId))
            .collect();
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
        taskType: v.optional(v.union(
            v.literal("python"),
            v.literal("ml_training"),
            v.literal("data_analysis")
        )),
        priority: v.number(),
        fileStorageId: v.string(),
        datasetStorageId: v.optional(v.string()),
        datasetUrl: v.optional(v.string()),
        requirementsStorageId: v.optional(v.string()),
        requiresGpu: v.optional(v.boolean()),
        gpuMemoryMb: v.optional(v.number()),
        cpuCores: v.number(),
        memoryMb: v.number(),
        maxExecutionTime: v.number(),
        userId: v.string(),
    },
    handler: async (ctx, args) => {
        const taskId = `task_${Math.floor(Math.random() * 1000000)}`;
        
        // Find user and increment task count
        const user = await ctx.db
            .query("users")
            .withIndex("by_userId", (q) => q.eq("userId", args.userId))
            .first();
        
        if (user) {
            await ctx.db.patch(user._id, {
                taskCount: (user.taskCount || 0) + 1
            });
        }

        return await ctx.db.insert("tasks", {
            ...args,
            taskId,
            status: "queued",
            submittedAt: Date.now(),
            retryCount: 0,
        });
    },
});

export const updateStatus = mutation({
    args: {
        taskId: v.string(),
        status: v.string(),
        workerId: v.optional(v.number()),
        coordinatorId: v.optional(v.string()),
        startedAt: v.optional(v.number()),
        completedAt: v.optional(v.number()),
        executionTime: v.optional(v.number()),
        outputStorageId: v.optional(v.string()),
        outputPath: v.optional(v.string()),
        modelStorageId: v.optional(v.string()),
        logsStorageId: v.optional(v.string()),
        exitCode: v.optional(v.number()),
        errorMessage: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const { taskId, ...updates } = args;
        const task = await ctx.db
            .query("tasks")
            .filter((q) => q.eq(q.field("taskId"), taskId))
            .first();

        if (task) {
            await ctx.db.patch(task._id, updates);
        }
    },
});
