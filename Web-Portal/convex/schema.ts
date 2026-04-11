import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
    users: defineTable({
        userId: v.string(), // Clerk ID
        email: v.string(),
        name: v.string(),
        role: v.union(v.literal("student"), v.literal("coordinator"), v.literal("admin")),
        createdAt: v.number(),
        taskCount: v.number(),
        quota: v.number(), // max tasks allowed
    })
        .index("by_email", ["email"])
        .index("by_userId", ["userId"]),

    tasks: defineTable({
        taskId: v.string(),          // e.g. "task_12345"
        userId: v.string(),
        name: v.string(),
        type: v.string(),            // "python" | "ml" | "analysis"
        taskType: v.optional(v.union(
            v.literal("python"),
            v.literal("ml_training"),
            v.literal("data_analysis")
        )),
        requiresGpu: v.optional(v.boolean()),
        gpuMemoryMb: v.optional(v.number()),
        datasetStorageId: v.optional(v.string()),
        requirementsStorageId: v.optional(v.string()),
        datasetUrl: v.optional(v.string()),
        requirementsUrl: v.optional(v.string()),
        checkpointInterval: v.optional(v.number()),
        checkpointStorageIds: v.optional(v.array(v.string())),
        modelStorageId: v.optional(v.string()),
        logsStorageId: v.optional(v.string()),
        status: v.string(),          // "queued" | "assigned" | "executing" | "completed" | "failed" | "timeout"
        priority: v.number(),        // 1=low, 2=normal, 3=high
        filePath: v.optional(v.string()), // Deprecated in favor of fileStorageId, kept for backward compat if needed? Or just remove.
        fileStorageId: v.string(),   // REQUIRED for new flow
        outputStorageId: v.optional(v.string()),
        outputPath: v.optional(v.string()),
        workerId: v.optional(v.number()),
        coordinatorId: v.optional(v.string()), // Scopes task to a coordinator's worker
        submittedAt: v.number(),
        startedAt: v.optional(v.number()),
        completedAt: v.optional(v.number()),
        executionTime: v.optional(v.number()),
        exitCode: v.optional(v.number()),
        errorMessage: v.optional(v.string()),
        cpuCores: v.number(),
        memoryMb: v.number(),
        maxExecutionTime: v.number(),
        retryCount: v.number(),
    })
        .index("by_user", ["userId"])
        .index("by_status", ["status"])
        .index("by_submitted", ["submittedAt"]),

    workers: defineTable({
        workerId: v.number(),
        hostname: v.string(),
        ipAddress: v.string(),
        coordinatorId: v.optional(v.string()), // links worker to its coordinator
        status: v.string(),          // "idle" | "executing" | "offline"
        currentTaskId: v.optional(v.string()),
        cpuUsagePercent: v.number(),
        memoryUsedMb: v.number(),
        lastHeartbeat: v.number(),
        softwareInventory: v.array(v.string()),
        capabilities: v.object({
            hasPython: v.boolean(),
            hasNode: v.boolean(),
            maxCpuCores: v.number(),
            maxMemoryMb: v.number(),
        }),
    })
        .index("by_status", ["status"])
        .index("by_coordinator", ["coordinatorId"])
        .index("by_coord_worker", ["coordinatorId", "workerId"]),

    coordinators: defineTable({
        coordinatorId: v.string(),       // unique ID, e.g. "coord_lab1"
        name: v.string(),                // human-readable, e.g. "Lab 1"
        userId: v.optional(v.string()),  // Clerk user ID managing this coordinator
        host: v.string(),                // IP/hostname of the C coordinator
        port: v.number(),                // port (5000)
        status: v.string(),              // "online" | "offline"
        lastHeartbeat: v.number(),
        workerCount: v.number(),
    })
        .index("by_coordinatorId", ["coordinatorId"])
        .index("by_userId", ["userId"]),

    systemMetrics: defineTable({
        timestamp: v.number(),
        totalTasks: v.number(),
        completedTasks: v.number(),
        failedTasks: v.number(),
        activeWorkers: v.number(),
        avgExecutionTime: v.number(),
        queueLength: v.number(),
    }).index("by_timestamp", ["timestamp"]),

    alerts: defineTable({
        type: v.string(),            // "QUEUE_PRESSURE" | "WORKER_OFFLINE" | "TASK_FAILED"
        severity: v.string(),        // "info" | "warning" | "critical"
        message: v.string(),
        acknowledged: v.boolean(),
        createdAt: v.number(),
        resolvedAt: v.optional(v.number()),
    }).index("by_acknowledged", ["acknowledged"]),

    auditLog: defineTable({
        userId: v.optional(v.string()),
        action: v.string(),
        entityType: v.string(),
        entityId: v.string(),
        details: v.string(),
        timestamp: v.number(),
    }).index("by_timestamp", ["timestamp"]),
});
