import { AuditLog, Task } from "../types";

const tasks = new Map<string, Task>()
const auditLogs: AuditLog[] = []

export const store = {
    getAllTasks(): Task[] {
        return Array.from(tasks.values()).sort(
            (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        )
    },

    getTaskById(id: string): Task | undefined {
        return tasks.get(id)
    },

    createTask(task: Task): Task {
        tasks.set(task.id, task)

        return task
    },

    updateTask(id: string, updates: Partial<Task>): Task | undefined {
        const existing = tasks.get(id)
        if (!existing) return undefined
        
        const updated = { ...existing, ...updates }
        tasks.set(id, updated)
        
        return updated
    },

    deleteTask(id: string): boolean {
        return tasks.delete(id)
    },

    appendAuditLog(log: AuditLog): AuditLog {
        auditLogs.push(log)

        return log
    },

    getAuditLogsByTaskId(taskId: string): AuditLog[] {
        return auditLogs.filter((log) => log.taskId === taskId)
    },

    getAllAuditLogs(): AuditLog[] {
        return [...auditLogs]
    },
}