import { useMemo, useState } from 'react';
import './App.css';

const generateTaskId = (() => {
  let counter = 0;
  return () => {
    counter += 1;
    return `task-${Date.now()}-${counter}`;
  };
})();

const createTask = (label) => ({
  id: generateTaskId(),
  label,
  createdAt: new Date().toISOString(),
});

const initialTasks = [
  createTask('Sketch the drag-and-drop flow'),
  createTask('Implement the first todo component draft'),
  createTask('Polish the UI so future me smiles'),
];

const formatTimestamp = (isoTimestamp) =>
  new Date(isoTimestamp).toLocaleString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

function App() {
  const [todoTasks, setTodoTasks] = useState(initialTasks);
  const [completedTasks, setCompletedTasks] = useState([]);
  const [newTaskLabel, setNewTaskLabel] = useState('');
  const [draggedTaskId, setDraggedTaskId] = useState(null);

  const isDragging = useMemo(() => Boolean(draggedTaskId), [draggedTaskId]);

  const handleAddTask = (event) => {
    event.preventDefault();
    const trimmed = newTaskLabel.trim();
    if (!trimmed) {
      return;
    }

    setTodoTasks((prev) => [...prev, createTask(trimmed)]);
    setNewTaskLabel('');
  };

  const handleDragStart = (event, taskId) => {
    setDraggedTaskId(taskId);
    event.dataTransfer.setData('text/plain', taskId);
    event.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggedTaskId(null);
  };

  const resolveDraggedId = (event) => {
    const fromEvent = event.dataTransfer?.getData('text/plain');
    return fromEvent || draggedTaskId;
  };

  const handleTodoItemDrop = (event, targetTaskId) => {
    event.preventDefault();
    const taskId = resolveDraggedId(event);
    if (!taskId || taskId === targetTaskId) {
      setDraggedTaskId(null);
      return;
    }

    setTodoTasks((prev) => {
      const currentIndex = prev.findIndex((task) => task.id === taskId);
      const targetIndex = prev.findIndex((task) => task.id === targetTaskId);
      if (currentIndex === -1 || targetIndex === -1) {
        return prev;
      }

      const updated = [...prev];
      const [draggedTask] = updated.splice(currentIndex, 1);
      updated.splice(targetIndex, 0, draggedTask);
      return updated;
    });

    setDraggedTaskId(null);
  };

  const handleTodoListDrop = (event) => {
    event.preventDefault();
    const taskId = resolveDraggedId(event);
    if (!taskId) {
      setDraggedTaskId(null);
      return;
    }

    setTodoTasks((prev) => {
      const currentIndex = prev.findIndex((task) => task.id === taskId);
      if (currentIndex === -1 || currentIndex === prev.length - 1) {
        return prev;
      }

      const updated = [...prev];
      const [draggedTask] = updated.splice(currentIndex, 1);
      updated.push(draggedTask);
      return updated;
    });

    setDraggedTaskId(null);
  };

  const handleCompleteDrop = (event) => {
    event.preventDefault();
    const taskId = resolveDraggedId(event);
    if (!taskId) {
      setDraggedTaskId(null);
      return;
    }

    setTodoTasks((prevTodo) => {
      const taskIndex = prevTodo.findIndex((task) => task.id === taskId);
      if (taskIndex === -1) {
        return prevTodo;
      }

      const updatedTodo = [...prevTodo];
      const [completedTask] = updatedTodo.splice(taskIndex, 1);

      setCompletedTasks((prevCompleted) => [
        {
          ...completedTask,
          completedAt: new Date().toISOString(),
        },
        ...prevCompleted,
      ]);

      return updatedTodo;
    });

    setDraggedTaskId(null);
  };

  return (
    <div className="page">
      <main className="board">
        <header className="board__header">
          <h1 className="board__title">Todo Command Center</h1>
          <p className="board__subtitle">
            Drag items to reorder them, or drop a task into the completion zone to timestamp the win.
          </p>
        </header>

        <form className="task-form" onSubmit={handleAddTask}>
          <label className="task-form__label" htmlFor="new-task">
            Add a task
          </label>
          <div className="task-form__controls">
            <input
              id="new-task"
              className="task-form__input"
              placeholder="Ship the next brilliant idea"
              value={newTaskLabel}
              onChange={(event) => setNewTaskLabel(event.target.value)}
            />
            <button className="task-form__button" type="submit">
              Add
            </button>
          </div>
        </form>

        <section className="todo">
          <h2 className="section-title">Active Tasks</h2>
          <div
            className={`todo__list ${isDragging ? 'todo__list--dragging' : ''}`}
            onDragOver={(event) => event.preventDefault()}
            onDrop={handleTodoListDrop}
          >
            {todoTasks.length === 0 ? (
              <p className="empty-state">No active tasks. Grab a coffee or dream up something new.</p>
            ) : (
              <ul className="task-items">
                {todoTasks.map((task) => (
                  <li
                    key={task.id}
                    className={`task-card ${draggedTaskId === task.id ? 'task-card--dragged' : ''}`}
                    draggable
                    onDragStart={(event) => handleDragStart(event, task.id)}
                    onDragEnd={handleDragEnd}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => handleTodoItemDrop(event, task.id)}
                  >
                    <div className="task-card__content">
                      <p className="task-card__label">{task.label}</p>
                      <p className="task-card__meta">Created {formatTimestamp(task.createdAt)}</p>
                    </div>
                    <span className="task-card__hint">Drag me</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section
          className={`complete-zone ${isDragging ? 'complete-zone--active' : ''}`}
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleCompleteDrop}
        >
          <h2 className="section-title">Completion Drop Zone</h2>
          <p className="complete-zone__subtitle">
            Drop a task here to mark it done and stamp the moment in time.
          </p>
        </section>

        <section className="completed">
          <h2 className="section-title">Completed Tasks</h2>
          {completedTasks.length === 0 ? (
            <p className="empty-state">No wins logged yet — the finish line is waiting.</p>
          ) : (
            <ul className="completed__list">
              {completedTasks.map((task) => (
                <li key={task.id} className="completed__item">
                  <div>
                    <p className="completed__label">{task.label}</p>
                    <p className="completed__meta">
                      Completed {task.completedAt ? formatTimestamp(task.completedAt) : 'just now'}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
