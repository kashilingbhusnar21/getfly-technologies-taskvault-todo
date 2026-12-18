import React, { useCallback, useEffect, useState } from 'react';
import {
  createTask,
  deleteTask,
  fetchProfile,
  fetchTasks,
  fetchTaskStats,
  getToken,
  logoutUser,
  updateTask,
} from './api/todoApi';
import AuthPage from './components/AuthPage';
import TaskOverview from './components/TaskOverview';
import TaskFormModal from './components/TaskFormModal';
import ProfileModal from './components/ProfileModal';

const INITIAL_STATS = { total: 0, pending: 0, completed: 0, overdue: 0, upcoming: 0 };
const INITIAL_FILTERS = { status: '', priority: '', search: '' };

function formatDueDate(isoString) {
  return new Date(isoString).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(INITIAL_STATS);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [taskModal, setTaskModal] = useState({ open: false, task: null });
  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => {
    async function restoreSession() {
      if (!getToken()) {
        setAuthChecking(false);
        return;
      }
      try {
        const profile = await fetchProfile();
        setUser(profile);
      } catch {
        logoutUser();
      } finally {
        setAuthChecking(false);
      }
    }
    restoreSession();
  }, []);

  const loadTasks = useCallback(async (activeFilters) => {
    try {
      setLoading(true);
      setError('');
      const [taskList, taskStats] = await Promise.all([
        fetchTasks(activeFilters),
        fetchTaskStats(),
      ]);
      setTasks(taskList);
      setStats(taskStats);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    const timer = setTimeout(() => {
      loadTasks(filters);
    }, 180);
    return () => clearTimeout(timer);
  }, [user, filters, loadTasks]);

  function handleLogout() {
    logoutUser();
    setUser(null);
    setTasks([]);
    setStats(INITIAL_STATS);
    setFilters(INITIAL_FILTERS);
  }

  async function handleSaveTask(payload) {
    if (taskModal.task) {
      await updateTask(taskModal.task._id, payload);
    } else {
      await createTask(payload);
    }
    await loadTasks(filters);
  }

  async function handleToggleComplete(task) {
    await updateTask(task._id, { completed: !task.completed });
    await loadTasks(filters);
  }

  async function handleDeleteTask(id) {
    await deleteTask(id);
    await loadTasks(filters);
  }

  if (authChecking) {
    return <div className="auth-wrap">Loading...</div>;
  }

  if (!user) {
    return <AuthPage onAuthenticated={setUser} />;
  }

  const now = Date.now();

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <h1>TaskVault</h1>
          <p>Signed in as <strong>{user.name}</strong> ({user.email})</p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setTaskModal({ open: true, task: null })}
          >
            + New Task
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowProfile(true)}
          >
            Profile
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      {error && <div className="alert-error">{error}</div>}

      <TaskOverview
        stats={stats}
        activeStatus={filters.status}
        onSelectStatus={(status) => setFilters((prev) => ({ ...prev, status }))}
      />

      <section className="filter-bar" aria-label="Search and filter tasks">
        <input
          type="search"
          placeholder="Search your tasks by title or description..."
          value={filters.search}
          onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
        />

        <select
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="upcoming">Upcoming</option>
          <option value="overdue">Overdue</option>
          <option value="completed">Completed</option>
        </select>

        <select
          aria-label="Filter by priority"
          value={filters.priority}
          onChange={(e) => setFilters((prev) => ({ ...prev, priority: e.target.value }))}
        >
          <option value="">All Priorities</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
        </select>

        {(filters.status || filters.priority || filters.search) && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setFilters(INITIAL_FILTERS)}
          >
            Clear
          </button>
        )}
      </section>

      {loading ? (
        <div className="empty-state">Loading your tasks...</div>
      ) : tasks.length === 0 ? (
        <div className="empty-state">
          No tasks found. Click <strong>+ New Task</strong> to add one.
        </div>
      ) : (
        <div className="task-list">
          {tasks.map((task) => {
            const isOverdue = !task.completed && new Date(task.dueDate).getTime() < now;
            return (
              <div key={task._id} className={`task-card${task.completed ? ' completed' : ''}`}>
                <div style={{ flex: '1 1 300px' }}>
                  <div className="task-title">{task.title}</div>
                  {task.description && <div className="task-desc">{task.description}</div>}
                  <div className="task-meta">
                    <span className={`badge prio-${task.priority}`}>{task.priority}</span>
                    {isOverdue && <span className="badge overdue-tag">Overdue</span>}
                    <span>Due: {formatDueDate(task.dueDate)}</span>
                  </div>
                </div>

                <div className="task-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => handleToggleComplete(task)}
                  >
                    {task.completed ? 'Reopen' : 'Complete'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setTaskModal({ open: true, task })}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => handleDeleteTask(task._id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {taskModal.open && (
        <TaskFormModal
          initialTask={taskModal.task}
          onClose={() => setTaskModal({ open: false, task: null })}
          onSubmit={handleSaveTask}
        />
      )}

      {showProfile && (
        <ProfileModal
          user={user}
          onClose={() => setShowProfile(false)}
          onUserUpdated={setUser}
        />
      )}
    </div>
  );
}
