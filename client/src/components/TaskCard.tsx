import { useState } from "react";
import { api } from "../api";
import type { Actor, Task, TaskStatus } from "../types";
import { STATUS_LABELS, STATUS_ORDER } from "../types";

interface Props {
    task: Task;
    actor: Actor;
    onUpdated: () => void;
    onDeleted: () => void;
    onViewLogs: () => void;
}

export function TaskCard({ task, actor, onUpdated, onDeleted, onViewLogs }: Props) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const currentIndex = STATUS_ORDER.indexOf(task.status);
    const nextStatus: TaskStatus | null = currentIndex < STATUS_ORDER.length - 1 ? STATUS_ORDER[currentIndex + 1] : null;
    const isDone = task.status === "done";

    async function handleAdvance() {
        if (!nextStatus) return;
        
        setLoading(true);
        setError(null);

        try {
            await api.updateStatus(task.id, nextStatus, actor);
            onUpdated();
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    }

    async function handleDelete() {
        if (!window.confirm(`Delete "${task.title}"?`)) return;
            setLoading(true);
        try {
            await api.deleteTask(task.id);
            onDeleted();
        } catch (e: any) {
            setError(e.message);
            setLoading(false);
        }
    }

    return (
        <div className={`task-card task-card--${task.status}`}>
            <div className="task-card__header">
                <span className={`status-badge status-${task.status}`}>{STATUS_LABELS[task.status]}</span>
                <button className="btn-icon btn-delete" onClick={handleDelete} disabled={loading} aria-label="Delete task" title="Delete task">✕</button>
            </div>
            <h3 className="task-card__title">{task.title}</h3>
            {task.description && (
            <p className="task-card__desc">{task.description}</p>)}
            {error && <p className="form-error task-card__error">{error}</p>}
            <div className="status-track">
                {STATUS_ORDER.map((s, i) => (
                <div key={s} className={`status-track__step ${i <= currentIndex ? "status-track__step--done" : ""}`} title={STATUS_LABELS[s]} />))}
            </div>
            <div className="task-card__actions">
                <button className="btn-text" onClick={onViewLogs} disabled={loading}>View Logs</button>
                {!isDone && (
                <button className="btn-primary" onClick={handleAdvance} disabled={loading}>
                    {loading ? "..." : `→ ${STATUS_LABELS[nextStatus!]}`}
                </button>)}
                {isDone && <span className="task-done-badge">✓ Done</span>}
            </div>
        </div>
    );
}