import type { Actor, AuditLog, Task, TaskStatus } from "./types";

const BASE_URL = import.meta.env.VITE_API_ENDPOINT || "http://localhost:3000";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${BASE_URL}${path}`, {
        headers: { "Content-Type": "application/json" },
        ...options,
    });

    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        
        throw new Error(body.error || `HTTP ${res.status}`);
    }

    if (res.status === 204) return undefined as T;

    return res.json();
}

export const api = {
    getTasks(): Promise<Task[]> {
        return request<Task[]>("/tasks");
    },

    createTask(data: { title: string; description?: string; actor: Actor }): Promise<Task> {
        return request<Task>("/tasks", {
            method: "POST",
            body: JSON.stringify(data),
        });
    },

    updateStatus(taskId: string, status: TaskStatus, actor: Actor): Promise<Task> {
        return request<Task>(`/tasks/${taskId}/status`, {
            method: "PUT",
            body: JSON.stringify({ status, actor }),
        });
    },

    deleteTask(taskId: string): Promise<void> {
        return request<void>(`/tasks/${taskId}`, { method: "DELETE" });
    },

    getAuditLogs(taskId: string): Promise<AuditLog[]> {
        return request<AuditLog[]>(`/tasks/${taskId}/audit-logs`);
    },
}