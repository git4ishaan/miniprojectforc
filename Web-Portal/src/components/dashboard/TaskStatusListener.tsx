"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useUser } from "@clerk/nextjs";
import { useEffect, useRef, useState } from "react";
import { Toast, ToastType } from "../ui/Toast";
import { useNotifications } from "@/context/NotificationContext";

export default function TaskStatusListener() {
    const { user } = useUser();
    const userId = user?.id;
    const tasks = useQuery(api.tasks.listByUser, userId ? { userId } : "skip");
    const { addNotification } = useNotifications();

    const [toast, setToast] = useState<{ message: string; type: ToastType; isVisible: boolean }>({
        message: "",
        type: "success",
        isVisible: false
    });

    const previousStatuses = useRef<Map<string, string>>(new Map());
    const isInitialized = useRef(false);

    useEffect(() => {
        if (!tasks) return;

        if (!isInitialized.current) {
            tasks.forEach((task: any) => {
                previousStatuses.current.set(task.taskId, task.status);
            });
            isInitialized.current = true;
            return;
        }

        const currentStatusMap = new Map<string, string>();

        tasks.forEach((task: any) => {
            currentStatusMap.set(task.taskId, task.status);

            const prevStatus = previousStatuses.current.get(task.taskId);

            if (prevStatus && prevStatus !== task.status) {
                if (task.status === "completed") {
                    const msg = `Task "${task.name}" completed successfully!`;
                    setToast({
                        message: msg,
                        type: "success",
                        isVisible: true
                    });
                    addNotification({
                        title: "Task Completed",
                        message: msg,
                        type: "success",
                        link: `/dashboard/results/${task._id}`
                    });
                } else if (task.status === "failed") {
                    const msg = `Task "${task.name}" failed: ${task.errorMessage || "Unknown error"}`;
                    setToast({
                        message: msg,
                        type: "error",
                        isVisible: true
                    });
                    addNotification({
                        title: "Task Failed",
                        message: msg,
                        type: "error",
                        link: `/dashboard/results/${task._id}`
                    });
                }
            }
        });

        previousStatuses.current = currentStatusMap;

    }, [tasks, addNotification]);

    const closeToast = () => {
        setToast(prev => ({ ...prev, isVisible: false }));
    };

    return (
        <Toast
            message={toast.message}
            type={toast.type}
            isVisible={toast.isVisible}
            onClose={closeToast}
        />
    );
}
