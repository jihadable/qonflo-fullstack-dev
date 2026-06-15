import { Request, Response, Router } from "express";
import { v4 as uuidv4 } from "uuid";
import { store } from "../store/inMemory";
import { PREDEFINED_USERS, STATUS_ORDER, TaskStatus } from "../types";

export const taskRouter = Router()

// GET /tasks — list all tasks
taskRouter.get("/", (_req: Request, res: Response) => {
    res.json(store.getAllTasks())
})

// POST /tasks — create a new task
taskRouter.post("/", (req: Request, res: Response) => {
    const { title, description, actor } = req.body

    if (!title || typeof title !== "string" || title.trim() === "") {
        res.status(400).json({ error: "title is required" })
        
        return
    }

    if (!actor || !PREDEFINED_USERS.includes(actor)) {
        res.status(400).json({ error: `actor must be one of: ${PREDEFINED_USERS.join(", ")}` })
        
        return
    }

    const now = new Date().toISOString()
    const task = store.createTask({
        id: uuidv4(),
        title: title.trim(),
        description: description?.trim() || undefined,
        status: "to_do",
        createdAt: now,
        updatedAt: now,
    })

    store.appendAuditLog({
        id: uuidv4(),
        taskId: task.id,
        taskTitle: task.title,
        actor,
        fromStatus: null,
        toStatus: "to_do",
        changedAt: now,
    })

    res.status(201).json(task)
})

// PUT /tasks/:id/status — update task status
taskRouter.put("/:id/status", (req: Request, res: Response) => {
    const { id } = req.params
    const { status, actor } = req.body

    const task = store.getTaskById(id as string)
    if (!task) {
        res.status(404).json({ error: "Task not found" })
        
        return
    }

    if (!actor || !PREDEFINED_USERS.includes(actor)) {
        res.status(400).json({ error: `actor must be one of: ${PREDEFINED_USERS.join(", ")}` })
        
        return
    }

    if (!STATUS_ORDER.includes(status as TaskStatus)) {
        res.status(400).json({ error: `status must be one of: ${STATUS_ORDER.join(", ")}` })

        return
    }

    const newStatus = status as TaskStatus

    if (task.status === newStatus) {
        res.json({ task, message: "Status unchanged — no audit log created" })

        return
    }

    const currentIndex = STATUS_ORDER.indexOf(task.status)
    const newIndex = STATUS_ORDER.indexOf(newStatus)
    if (newIndex !== currentIndex + 1) {
        res.status(422).json({
            error: `Invalid status transition: cannot go from "${task.status}" to "${newStatus}". Next allowed status is "${STATUS_ORDER[currentIndex + 1] ?? "none (task is done)"}"`,
        })

        return
    }

    const now = new Date().toISOString()
    const updated = store.updateTask(id as string, { status: newStatus, updatedAt: now })!

    store.appendAuditLog({
        id: uuidv4(),
        taskId: task.id,
        taskTitle: task.title,
        actor,
        fromStatus: task.status,
        toStatus: newStatus,
        changedAt: now,
    })

    res.json(updated)
})

// DELETE /tasks/:id
taskRouter.delete("/:id", (req: Request, res: Response) => {
    const { id } = req.params
    const task = store.getTaskById(id as string)
    if (!task) {
        res.status(404).json({ error: "Task not found" })

        return
    }

    store.deleteTask(id as string)

    res.status(204).send()
})

// GET /tasks/:id/audit-logs
taskRouter.get("/:id/audit-logs", (req: Request, res: Response) => {
    const { id } = req.params
    const task = store.getTaskById(id as string)
    if (!task) {
        res.status(404).json({ error: "Task not found" })

        return
    }

    res.json(store.getAuditLogsByTaskId(id as string))
})