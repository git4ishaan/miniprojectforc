import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// List all coordinators (for admin dashboard)
export const list = query({
    handler: async (ctx) => {
        return await ctx.db.query("coordinators").collect();
    },
});

// Get coordinator record by its coordinatorId string
export const getById = query({
    args: { coordinatorId: v.string() },
    handler: async (ctx, args) => {
        return await ctx.db
            .query("coordinators")
            .withIndex("by_coordinatorId", (q) => q.eq("coordinatorId", args.coordinatorId))
            .first();
    },
});

// Get coordinator record for the logged-in user (by Clerk userId)
export const getByUserId = query({
    args: { userId: v.string() },
    handler: async (ctx, args) => {
        return await ctx.db
            .query("coordinators")
            .withIndex("by_userId", (q) => q.eq("userId", args.userId))
            .first();
    },
});

// Register / upsert a coordinator (called by bridge on startup)
export const register = mutation({
    args: {
        coordinatorId: v.string(),
        name: v.string(),
        host: v.string(),
        port: v.number(),
        userId: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const existing = await ctx.db
            .query("coordinators")
            .withIndex("by_coordinatorId", (q) => q.eq("coordinatorId", args.coordinatorId))
            .first();

        if (existing) {
            await ctx.db.patch(existing._id, {
                name: args.name,
                host: args.host,
                port: args.port,
                status: "online",
                lastHeartbeat: Date.now(),
                ...(args.userId ? { userId: args.userId } : {}),
            });
            return existing._id;
        }

        return await ctx.db.insert("coordinators", {
            coordinatorId: args.coordinatorId,
            name: args.name,
            userId: args.userId,
            host: args.host,
            port: args.port,
            status: "online",
            lastHeartbeat: Date.now(),
            workerCount: 0,
        });
    },
});

// Update heartbeat (called periodically by bridge)
export const updateHeartbeat = mutation({
    args: {
        coordinatorId: v.string(),
        workerCount: v.optional(v.number()),
    },
    handler: async (ctx, args) => {
        const coord = await ctx.db
            .query("coordinators")
            .withIndex("by_coordinatorId", (q) => q.eq("coordinatorId", args.coordinatorId))
            .first();

        if (coord) {
            await ctx.db.patch(coord._id, {
                lastHeartbeat: Date.now(),
                status: "online",
                ...(args.workerCount !== undefined ? { workerCount: args.workerCount } : {}),
            });
        }
    },
});

// Mark coordinator offline (called by bridge on shutdown)
export const markOffline = mutation({
    args: { coordinatorId: v.string() },
    handler: async (ctx, args) => {
        const coord = await ctx.db
            .query("coordinators")
            .withIndex("by_coordinatorId", (q) => q.eq("coordinatorId", args.coordinatorId))
            .first();

        if (coord) {
            await ctx.db.patch(coord._id, { status: "offline" });
        }
    },
});

// Admin-only: Assign a user to a coordinator
export const assignUserId = mutation({
    args: {
        coordinatorId: v.string(),
        userId: v.string(),
    },
    handler: async (ctx, args) => {
        const coord = await ctx.db
            .query("coordinators")
            .withIndex("by_coordinatorId", (q) => q.eq("coordinatorId", args.coordinatorId))
            .first();

        if (!coord) {
            throw new Error("Coordinator not found");
        }

        await ctx.db.patch(coord._id, { userId: args.userId });
        return coord._id;
    },
});
