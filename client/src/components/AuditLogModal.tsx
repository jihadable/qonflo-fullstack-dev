import { useEffect, useState } from "react";
import { api } from "../api";
import type { AuditLog, Task } from "../types";
import { STATUS_LABELS } from "../types";

interface Props {
    task: Task;
    onClose: () => void;
}

function formatDate(iso: string): string {
    return new Date(iso).toLocaleString("en-GB", {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
    });
}

export function AuditLogModal({ task, onClose }: Props) {
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        api
        .getAuditLogs(task.id)
        .then(setLogs)
        .catch((e: Error) => setError(e.message))
        .finally(() => setLoading(false));
    }, [task.id]);

    function formatLogEntry(log: AuditLog): string {
        if (log.fromStatus === null) {
            return `User "${log.actor}" created task "${log.taskTitle}" with status "${STATUS_LABELS[log.toStatus]}" at ${formatDate(log.changedAt)}`;
        }

        return `User "${log.actor}" changed Task "${log.taskTitle}" status from "${STATUS_LABELS[log.fromStatus]}" to "${STATUS_LABELS[log.toStatus]}" at ${formatDate(log.changedAt)}`;
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Audit Log — {task.title}</h3>
                    <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
                </div>
                <div className="modal-body">
                    {loading && <p className="log-empty">Loading logs...</p>}
                    {error && <p className="form-error">{error}</p>}
                    {!loading && !error && logs.length === 0 && (
                    <p className="log-empty">No audit logs yet.</p>)}
                    {!loading && logs.length > 0 && (
                    <ol className="audit-log-list">
                    {logs.map((log) => (
                        <li key={log.id} className="audit-log-entry">
                        <span className="log-dot" />
                        <div className="log-content">
                            <p className="log-text">{formatLogEntry(log)}</p>
                            {log.fromStatus !== null && (
                            <div className="log-badges">
                                <span className={`status-badge status-${log.fromStatus}`}>
                                {STATUS_LABELS[log.fromStatus]}
                                </span>
                                <span className="log-arrow">→</span>
                                <span className={`status-badge status-${log.toStatus}`}>
                                {STATUS_LABELS[log.toStatus]}
                                </span>
                            </div>
                            )}
                        </div>
                        </li>))}
                    </ol>)}
                </div>
            </div>
        </div>
    );
}