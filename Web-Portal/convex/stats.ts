import { query } from "./_generated/server";

export const getSystemHealth = query({
    handler: async (ctx) => {
        // 1. Check Coordinator (Pick the most recently active one)
        const coordinators = await ctx.db.query("coordinators").collect();
        const coordinator = coordinators.sort((a, b) => b.lastHeartbeat - a.lastHeartbeat)[0];
        let coordinatorStatus = coordinator ? coordinator.status : "offline";
        if (coordinator && coordinatorStatus === "online" && (Date.now() - coordinator.lastHeartbeat > 30000)) {
            coordinatorStatus = "offline";
        }

        // 2. Check Database (it's up if this query runs)
        const databaseStatus = "healthy";

        // 3. Get Workers
        const workersRecords = await ctx.db.query("workers").collect();
        const workers = workersRecords.map(w => ({
            id: w._id,
            name: w.hostname.split('-').pop() || w.hostname,
            status: w.status as "healthy" | "warning" | "error" | "offline" | "busy"
        }));

        // 4. Latency
        const latency = coordinator ? Math.max(0, Date.now() - coordinator.lastHeartbeat) : 0;

        return {
            coordinator: coordinatorStatus,
            database: databaseStatus,
            workers: workers.slice(0, 5), // Keep it manageable for the bar
            latency
        };
    },
});
