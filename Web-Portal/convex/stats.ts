import { query } from "./_generated/server";

type HealthStatus = "healthy" | "warning" | "error" | "offline" | "busy";

export const getSystemHealth = query({
    handler: async (ctx) => {
        const workers = await ctx.db.query("workers").collect();

        const workersOut = workers.slice(0, 12).map((w) => {
            let status: HealthStatus = "healthy";
            if (w.status === "offline") status = "offline";
            else if (w.status === "executing") status = "busy";
            else if (w.status === "idle") status = "healthy";

            return {
                id: String(w._id),
                name: w.hostname,
                status,
            };
        });

        return {
            coordinator: "healthy" as const,
            database: "healthy" as const,
            workers: workersOut,
            latency: 12,
        };
    },
});
