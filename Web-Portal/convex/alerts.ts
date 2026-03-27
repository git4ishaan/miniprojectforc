import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const getLatest = query({
    handler: async (ctx) => {
        const open = await ctx.db
            .query("alerts")
            .withIndex("by_acknowledged", (q) => q.eq("acknowledged", false))
            .collect();
        if (open.length === 0) return null;
        return open.sort((a, b) => b.createdAt - a.createdAt)[0];
    },
});

export const acknowledge = mutation({
    args: { alertId: v.id("alerts") },
    handler: async (ctx, args) => {
        await ctx.db.patch(args.alertId, {
            acknowledged: true,
            resolvedAt: Date.now(),
        });
    },
});
