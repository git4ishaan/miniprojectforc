import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const list = query({
    handler: async (ctx) => {
        return await ctx.db.query("workers").collect();
    },
});

// List workers belonging to a specific coordinator
export const listByCoordinator = query({
    args: { coordinatorId: v.string() },
    handler: async (ctx, args) => {
        return await ctx.db
            .query("workers")
            .withIndex("by_coordinator", (q) => q.eq("coordinatorId", args.coordinatorId))
            .collect();
    },
});

export const upsert = mutation({
    args: {
        hostname: v.string(),
        ipAddress: v.string(),
        workerId: v.number(), // ID from C Coordinator
        status: v.string(),
        cpuUsage: v.number(),
        memoryUsed: v.number(),
        taskId: v.optional(v.string()),
        coordinatorId: v.optional(v.string()), // Optional for backward compatibility
    },
    handler: async (ctx, args) => {
        const coordinatorId = args.coordinatorId || "default_coord";
        // Find existing worker for this specific coordinator
        const existing = await ctx.db
            .query("workers")
            .withIndex("by_coordinator", (q) => q.eq("coordinatorId", coordinatorId))
            .filter((q) => q.eq(q.field("workerId"), args.workerId))
            .first();

        const workerData = {
            status: args.status,
            cpuUsagePercent: args.cpuUsage,
            memoryUsedMb: args.memoryUsed,
            lastHeartbeat: Date.now(),
            currentTaskId: args.taskId,
            ipAddress: args.ipAddress,
            coordinatorId: coordinatorId,
        };

        if (existing) {
            await ctx.db.patch(existing._id, workerData);
        } else {
            await ctx.db.insert("workers", {
                ...workerData,
                workerId: args.workerId,
                hostname: args.hostname,
                softwareInventory: ["Python 3.10", "Node.js 18"],
                capabilities: {
                    hasPython: true,
                    hasNode: true,
                    maxCpuCores: 8,
                    maxMemoryMb: 16384
                }
            });
        }
    },
});
