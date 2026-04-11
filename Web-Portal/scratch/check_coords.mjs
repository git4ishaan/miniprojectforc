
import { ConvexHttpClient } from "convex/browser";
import * as dotenv from "dotenv";
import path from "path";

dotenv.config({ path: ".env.local" });

const client = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL);

async function check() {
    try {
        const coordinators = await client.query("coordinators:list");
        console.log("Coordinators in DB:", JSON.stringify(coordinators, null, 2));
        
        const health = await client.query("stats:getSystemHealth");
        console.log("Health Query result:", JSON.stringify(health, null, 2));
        
        console.log("Current Time:", Date.now());
    } catch (e) {
        console.error("Error:", e);
    }
}

check();
