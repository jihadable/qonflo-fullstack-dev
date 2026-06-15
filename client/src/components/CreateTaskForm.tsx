import React, { useState } from "react";
import { api } from "../api";
import type { Actor } from "../types";

interface Props {
    actor: Actor;
    onCreated: () => void;
}

export function CreateTaskForm({ actor, onCreated }: Props) {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!title.trim()) return;

        setLoading(true);
        setError(null);
        
        try {
            await api.createTask({ title: title.trim(), description: description.trim() || undefined, actor });
            setTitle("");
            setDescription("");
            onCreated();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <form className="create-task-form" onSubmit={handleSubmit}>
            <h2>New Task</h2>
            <div className="form-group">
                <label htmlFor="task-title">Title *</label>
                <input id="task-title" type="text" placeholder="What needs to be done?" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div className="form-group">
                <label htmlFor="task-desc">Description</label>
                <textarea id="task-desc" placeholder="Optional details..." value={description} onChange={(e) =>  setDescription(e.target.value)} rows={2} />
            </div>
            {error && <p className="form-error">{error}</p>}
            <button type="submit" disabled={loading || !title.trim()}>
                {loading ? "Creating..." : "Create Task"}
            </button>
        </form>
    );
}