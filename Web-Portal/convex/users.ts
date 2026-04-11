import { v } from "convex/values";
import { query, mutation, QueryCtx, MutationCtx } from "./_generated/server";

export const list = query({
    handler: async (ctx) => {
        return await ctx.db.query("users").order("desc").collect();
    },
});

export const get = query({
    args: { userId: v.optional(v.string()), email: v.optional(v.string()) },
    handler: async (ctx, args) => {
        if (args.userId) {
            // Check by userId (Clerk ID) first
            const user = await ctx.db
                .query("users")
                .withIndex("by_userId", (q) => q.eq("userId", args.userId!))
                .first();
            if (user) return user;

            // Fallback for demo_user or loose matching if needed (though userId index should cover it)
            if (args.userId === "demo_user") {
                return await ctx.db.query("users").first();
            }
        }
        if (args.email) {
            return await ctx.db.query("users").withIndex("by_email", (q) => q.eq("email", args.email!.toLowerCase())).first();
        }
        return null;
    },
});

export const store = mutation({
    args: {
        userId: v.string(),
        email: v.string(),
        name: v.string(),
    },
    handler: async (ctx, args) => {
        const user = await ctx.db
            .query("users")
            .withIndex("by_userId", (q) => q.eq("userId", args.userId))
            .first();

        // Check role by email (lowercase)
        const ADMIN_EMAILS = ["sohamparanjape1204@gmail.com"];
        const COORDINATOR_EMAILS = ["mathurraghav23@gmail.com"];

        const normalizedEmail = args.email.toLowerCase();
        let role: "admin" | "coordinator" | "student" = "student";

        if (ADMIN_EMAILS.includes(normalizedEmail)) {
            role = "admin";
        } else if (COORDINATOR_EMAILS.includes(normalizedEmail)) {
            role = "coordinator";
        }

        if (user) {
            // Determine if we should update the role
            // Only auto-upgrade if they are currently a student and match the bootstrap list
            let finalRole = user.role;
            if (user.role === "student" && role !== "student") {
                finalRole = role;
            }

            // Sync user data if any field has changed
            if (user.role !== finalRole || user.name !== args.name || user.email !== normalizedEmail) {
                await ctx.db.patch(user._id, {
                    name: args.name,
                    email: normalizedEmail,
                    role: finalRole,
                });
            }
            return user._id;
        }

        // Create new user
        const newUserId = await ctx.db.insert("users", {
            userId: args.userId,
            email: normalizedEmail,
            name: args.name,
            role: role,
            createdAt: Date.now(),
            taskCount: 0,
            quota: 10,
        });

        return newUserId;
    },
});

export const recalculateTaskCounts = mutation({
    handler: async (ctx) => {
        const users = await ctx.db.query("users").collect();
        let totalUpdated = 0;
        for (const user of users) {
            // Use the same userId matching logic as listByUser
            // Note: userId in users table is the Clerk ID.
            // tasks table also stores userId (Clerk ID) or "demo_user".
            const tasks = await ctx.db
                .query("tasks")
                .withIndex("by_user", (q) => q.eq("userId", user.userId))
                .collect();

            if (user.taskCount !== tasks.length) {
                await ctx.db.patch(user._id, { taskCount: tasks.length });
                totalUpdated++;
            }
        }
        return `Updated ${totalUpdated} users out of ${users.length}`;
    },
});

export const setRole = mutation({
    args: {
        targetUserId: v.string(), // Clerk ID of user to update
        role: v.union(v.literal("student"), v.literal("coordinator"), v.literal("admin")),
    },
    handler: async (ctx, args) => {
        const user = await ctx.db
            .query("users")
            .withIndex("by_userId", (q) => q.eq("userId", args.targetUserId))
            .first();

        if (!user) {
            throw new Error("User not found");
        }

        await ctx.db.patch(user._id, { role: args.role });
        return user._id;
    },
});
