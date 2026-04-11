import { query } from "./_generated/server";

export const getLatest = query({
    handler: async (ctx) => {
        return await ctx.db
            .query("systemMetrics")
            .withIndex("by_timestamp")
            .order("desc")
            .first();
    },
});

export const listRecent = query({
    handler: async (ctx) => {
        return await ctx.db
            .query("systemMetrics")
            .withIndex("by_timestamp")
            .order("desc")
            .take(50);
    },
});
