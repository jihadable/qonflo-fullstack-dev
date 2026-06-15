import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import "./App.css";
import { ActorSelector } from "./components/ActorSelector";
import { AuditLogModal } from "./components/AuditLogModal";
import { CreateTaskForm } from "./components/CreateTaskForm";
import { TaskCard } from "./components/TaskCard";
import { useActor } from "./hooks/useActor";
import type { Task } from "./types";

function App() {
    const { actor, setActor } = useActor();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState<string | null>(null);

    const fetchTasks = useCallback(async () => {
		try {
			const data = await api.getTasks();
			setTasks(data);
			setFetchError(null);
		} catch (e: any) {
			setFetchError(e.message);
		} finally {
			setLoading(false);
		}
    }, []);

    useEffect(() => {
      	fetchTasks();
    }, [fetchTasks]);

    return (
		<div className="app">
			<header className="app-header">
				<div className="app-header__inner">
					<div className="app-brand">
						<span className="app-brand__icon">⬡</span>
						<h1>TaskManager</h1>
					</div>
					<ActorSelector actor={actor} onChange={setActor} />
				</div>
			</header>
			<main className="app-main">
				<div className="sidebar">
					<CreateTaskForm actor={actor} onCreated={fetchTasks} />
				</div>
				<div className="task-area">
					<div className="task-area__header">
						<h2>Tasks</h2>
						<span className="task-count">{tasks.length} task{tasks.length !== 1 ? "s" : ""}</span>
					</div>
					{loading && <p className="state-msg">Loading tasks...</p>}
					{fetchError && (
					<div className="state-msg state-msg--error">
						<p>Could not connect to backend.</p>
						<p className="state-msg__detail">{fetchError}</p>
					</div>)}
					{!loading && !fetchError && tasks.length === 0 && (
					<p className="state-msg">No tasks yet. Create one on the left.</p>)}
					{!loading && tasks.length > 0 && (
					<div className="task-grid">
						{tasks.map((task) => (
						<TaskCard
							key={task.id}
							task={task}
							actor={actor}
							onUpdated={fetchTasks}
							onDeleted={fetchTasks}
							onViewLogs={() => setSelectedTask(task)}
						/>))}
					</div>)}
				</div>
			</main>
			{selectedTask && (
			<AuditLogModal task={selectedTask} onClose={() => setSelectedTask(null)} />)}
		</div>
    )
}

export default App;