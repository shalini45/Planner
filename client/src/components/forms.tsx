// Task and event editors, shared by the dashboard, task list, calendar and planner.
import { useState } from 'react';
import { useStore } from '../lib/store.tsx';
import type { Event, Task } from '../lib/types.ts';
import { addDays, friendly, fromMinutes, minutes } from '../lib/dates.ts';
import { Field, Form, Modal, Tick } from './ui.tsx';

export function TaskModal({ task, onClose }: { task: Partial<Task>; onClose: () => void }) {
  const { create, update, remove, data } = useStore();
  const [v, setV] = useState({
    title: task.title ?? '', description: task.description ?? '', category: task.category ?? '',
    tags: (task.tags ?? []).join(', '), priority: task.priority ?? 'medium',
    due_date: task.due_date ?? '', start_time: task.start_time ?? '',
  });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  const categories = [...new Set(data.tasks.map((t) => t.category).filter(Boolean))];
  const value = () => ({ ...v, priority: v.priority as Task['priority'], tags: v.tags.split(',').map((t) => t.trim()).filter(Boolean) });

  return (
    <Modal title={task.id ? 'Edit task' : 'New task'} onClose={onClose}>
      <Form onClose={onClose}
        onSubmit={() => (task.id ? update('tasks', task.id, value()) : create('tasks', value()))}
        onDelete={task.id ? () => remove('tasks', task.id!) : undefined}>
        <Field label="Title"><input autoFocus required maxLength={200} value={v.title} onChange={set('title')} /></Field>
        <Field label="Description"><textarea rows={3} value={v.description} onChange={set('description')} /></Field>
        <div className="grid2">
          <Field label="Due date"><input type="date" value={v.due_date} onChange={set('due_date')} /></Field>
          <Field label="Start time"><input type="time" value={v.start_time} onChange={set('start_time')} /></Field>
          <Field label="Priority">
            <select value={v.priority} onChange={set('priority')}>
              <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
            </select>
          </Field>
          <Field label="Category">
            <input list="task-categories" value={v.category} onChange={set('category')} maxLength={60} />
            <datalist id="task-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
          </Field>
        </div>
        <Field label="Tags (comma separated)"><input value={v.tags} onChange={set('tags')} /></Field>
      </Form>
    </Modal>
  );
}

export function EventModal({ event, onClose }: { event: Partial<Event>; onClose: () => void }) {
  const { create, update, remove } = useStore();
  const [v, setV] = useState({
    title: event.title ?? '', description: event.description ?? '', category: event.category ?? '',
    date: event.date ?? '', start_time: event.start_time ?? '09:00', end_time: event.end_time ?? '10:00',
  });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  // Changing the start keeps the duration.
  const setStart = (start: string) => {
    if (!start) return setV({ ...v, start_time: start });
    const length = Math.max(15, minutes(v.end_time || start) - minutes(v.start_time || start));
    setV({ ...v, start_time: start, end_time: fromMinutes(Math.min(23 * 60 + 59, minutes(start) + length)) });
  };

  return (
    <Modal title={event.id ? 'Edit event' : 'New event'} onClose={onClose}>
      <Form onClose={onClose}
        onSubmit={() => (event.id ? update('events', event.id, v) : create('events', v))}
        onDelete={event.id ? () => remove('events', event.id!) : undefined}>
        <Field label="Title"><input autoFocus required maxLength={200} value={v.title} onChange={set('title')} /></Field>
        <Field label="Date"><input type="date" required value={v.date} onChange={set('date')} /></Field>
        <div className="grid2">
          <Field label="Starts"><input type="time" required value={v.start_time} onChange={(e) => setStart(e.target.value)} /></Field>
          <Field label="Ends"><input type="time" required value={v.end_time} onChange={set('end_time')} /></Field>
        </div>
        {event.id && (
          <button type="button" className="btn ghost small" onClick={() => setV({ ...v, date: addDays(v.date, 1) })}>
            Move to the next day
          </button>
        )}
        <Field label="Category"><input value={v.category} onChange={set('category')} maxLength={60} placeholder="Work, health, family…" /></Field>
        <Field label="Description"><textarea rows={3} value={v.description} onChange={set('description')} /></Field>
      </Form>
    </Modal>
  );
}

export function TaskRow({ task, today, onEdit }: { task: Task; today: string; onEdit: (t: Task) => void }) {
  const { update } = useStore();
  const done = Boolean(task.completed_on);
  const overdue = !done && task.due_date !== '' && task.due_date < today;
  return (
    <div className="item">
      <Tick on={done} label={`Complete ${task.title}`} onClick={() => void update('tasks', task.id, { completed_on: done ? '' : today })} />
      <button className="item-main" onClick={() => onEdit(task)}>
        <span className={done ? 'struck' : ''}>{task.title}</span>
        <span className="meta">
          {task.due_date && <em className={overdue ? 'late' : ''}>{overdue ? 'Overdue · ' : ''}{friendly(task.due_date)}{task.start_time && ` ${task.start_time}`}</em>}
          {task.category && <em>{task.category}</em>}
          {task.tags.map((t) => <em key={t}>#{t}</em>)}
        </span>
      </button>
      <span className={`pill ${task.priority}`}>{task.priority}</span>
    </div>
  );
}
