import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getLatest = query({
    handler: async (ctx) => {
        return await ctx.db
            .query("alerts")
            .filter(q => q.eq(q.field("acknowledged"), false))
            .order("desc")
            .first();
    },
});

export const acknowledge = mutation({
    args: { alertId: v.id("alerts") },
    handler: async (ctx, args) => {
        await ctx.db.patch(args.alertId, { acknowledged: true });
    },
});
