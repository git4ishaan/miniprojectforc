const fs = require('fs');
const net = require('net');
const http = require('http');
const { ConvexHttpClient } = require("convex/browser");

// Environment Variables
const COORDINATOR_HOST = process.env.COORDINATOR_HOST || "127.0.0.1";
const COORDINATOR_PORT = parseInt(process.env.COORDINATOR_PORT || "5000");
const CONVEX_URL = process.env.CONVEX_URL || process.env.NEXT_PUBLIC_CONVEX_URL;
const SIMULATE = process.env.SIMULATE === "true";

if (!CONVEX_URL) {
    console.error("Error: CONVEX_URL is not defined.");
    console.log("Usage: CONVEX_URL=... node bridge.js");
    process.exit(1);
}

const convex = new ConvexHttpClient(CONVEX_URL);

console.log(`Bridge Service Starting...`);
console.log(`Convex URL: ${CONVEX_URL}`);
console.log(`Mode: ${SIMULATE ? "SIMULATION" : "BRIDGE"}`);

if (!SIMULATE) {
    console.log(`Target Coordinator: ${COORDINATOR_HOST}:${COORDINATOR_PORT}`);
    startBridge();
} else {
    startSimulation();
}

// --- BRIDGE MODE ---
function startBridge() {
    let client = new net.Socket();
    let reconnectInterval = 1000;

    function connect() {
        console.log(`Connecting to C Coordinator at ${COORDINATOR_HOST}:${COORDINATOR_PORT}...`);
        client.connect(COORDINATOR_PORT, COORDINATOR_HOST, () => {
            console.log('Connected to C Coordinator');
            reconnectInterval = 1000;
        });
    }

    client.on('data', (data) => {
        try {
            // Split by newline in case of multiple JSONs
            const msgs = data.toString().split('\n');
            for (const msg of msgs) {
                if (!msg.trim()) continue;
                try {
                    const payload = JSON.parse(msg);
                    handleCoordinatorMessage(payload);
                } catch (e) {
                    console.error('Failed to parse JSON:', msg);
                }
            }
        } catch (e) {
            console.error('Data handling error:', e.message);
        }
    });

    client.on('close', () => {
        console.log('Connection closed. Reconnecting in', reconnectInterval, 'ms');
        setTimeout(() => {
            connect();
            reconnectInterval = Math.min(reconnectInterval * 2, 30000);
        }, reconnectInterval);
    });

    client.on('error', (err) => {
        console.error('Connection error:', err.message);
        client.destroy();
    });

    connect();

    // Poll for queued tasks to send to Coordinator
    setInterval(checkForQueuedTasks, 2000, client);
}

// --- SIMULATION MODE ---
function startSimulation() {
    console.log("Starting simulation loop...");

    // 1. Simulate Worker Heartbeats
    const WORKER_COUNT = 5;
    const workers = Array.from({ length: WORKER_COUNT }, (_, i) => ({
        id: i + 1,
        status: "idle",
        taskId: null
    }));

    setInterval(() => {
        workers.forEach(w => {
            // Randomly change status
            if (Math.random() > 0.9) {
                if (w.status === "idle") {
                    w.status = "executing";
                    w.taskId = `sim_task_${Date.now()}`;
                } else {
                    w.status = "idle";
                    w.taskId = null;
                }
            }

            // Mock CPU varying around 20-80%
            const cpu = w.status === "executing" ? 50 + Math.random() * 40 : 5 + Math.random() * 10;
            const mem = w.status === "executing" ? 1024 + Math.random() * 512 : 256 + Math.random() * 64;

            handleCoordinatorMessage({
                type: 'HEARTBEAT',
                worker_id: w.id,
                status: w.status,
                cpu_usage_percent: cpu,
                memory_used_mb: mem
            });
        });
    }, 3000);

    // 2. Simulate Task Completion (via polling "executing" tasks in Convex)
    // In simulation, we just push random completions if we tracked them, 
    // but better to poll convex to see what's "executing" and randomly complete them.
    setInterval(async () => {
        try {
            // We can't query "executing" easily without index or client side filter
            // For sim, let's just complete a random task if we want, but better to stick to 
            // updating workers.
            // Let's create a completion event occasionally
            if (Math.random() > 0.8) {
                // Mock a completion
            }
        } catch (e) { }
    }, 5000);

    // Poll for queued tasks (to print them out)
    setInterval(checkForQueuedTasks, 5000, { write: (msg) => console.log("[SIM] Sent to Coordinator:", msg.toString()) });
}


// --- SHARED LOGIC ---

async function handleCoordinatorMessage(msg) {
    try {
        if (msg.type === 'TASK_COMPLETED') {
            console.log(`Task ${msg.task_id} completed (Exit: ${msg.exit_code})`);
            await convex.mutation("tasks:updateStatus", {
                taskId: msg.task_id,
                status: "completed", // or "failed" if exit_code != 0
                exitCode: msg.exit_code,
                workerId: msg.worker_id,
            });

            // Record metrics
            await convex.mutation("metrics:record", {
                queueLength: 0, // Need to fetch real queue length ideally
                activeWorkers: 1, // Placeholder
                completedTasks: 1,
                failedTasks: msg.exit_code !== 0 ? 1 : 0
            });

        } else if (msg.type === 'HEARTBEAT') {
            await convex.mutation("workers:upsert", {
                workerId: msg.worker_id,
                hostname: `worker-${msg.worker_id}`,
                ipAddress: "192.168.1." + (100 + msg.worker_id),
                status: msg.status,
                cpuUsage: msg.cpu_usage_percent,
                memoryUsed: msg.memory_used_mb,
                taskId: msg.task_id ? String(msg.task_id) : undefined
            });
        }
    } catch (e) {
        console.error("Convex Mutation Error:", e.message);
    }
}

async function checkForQueuedTasks(socket) {
    try {
        const tasks = await convex.query("tasks:listAll");
        const queued = tasks.filter(t => t.status === "queued");

        for (const task of queued) {
            console.log(`Dispatching Task ${task.taskId}...`);

            const payload = JSON.stringify({
                type: "SubmitTask", // Matches C Coordinator protocol
                task_id: task.taskId,
                priority: task.priority,
                // file_path: task.filePath // if needed
            });

            // Send to C Coordinator
            // Protocol: 4-byte length + JSON
            const msgProps = Buffer.from(payload);
            const lenBuf = Buffer.alloc(4);
            lenBuf.writeUInt32LE(msgProps.length, 0);

            if (socket && !socket.destroyed) {
                socket.write(Buffer.concat([lenBuf, msgProps]));

                // Mark as assigned
                await convex.mutation("tasks:updateStatus", {
                    taskId: task.taskId,
                    status: "assigned"
                });
            } else if (SIMULATE) {
                // In sim mode, just mark assigned
                await convex.mutation("tasks:updateStatus", {
                    taskId: task.taskId,
                    status: "assigned"
                });

                // In sim, also schedule a fake completion
                setTimeout(async () => {
                    console.log(`[SIM] Completing task ${task.taskId}`);
                    await handleCoordinatorMessage({
                        type: 'TASK_COMPLETED',
                        task_id: task.taskId,
                        exit_code: 0,
                        worker_id: Math.floor(Math.random() * 5) + 1
                    });
                }, 5000 + Math.random() * 5000); // 5-10s duration
            }
        }
    } catch (e) {
        console.error("Polling error:", e.message);
    }
}

// Health Check
http.createServer((req, res) => {
    res.writeHead(200);
    res.end('Bridge Running');
}).listen(8080);
