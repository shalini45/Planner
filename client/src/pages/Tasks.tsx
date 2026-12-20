import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useStore } from '../lib/store.tsx';
import { todayKey } from '../lib/dates.ts';
import { Card, Empty, PageHead, Tabs } from '../components/ui.tsx';
import { TaskModal, TaskRow } from '../components/forms.tsx';
import type { Task } from '../lib/types.ts';

type View = 'all' | 'today' | 'upcoming' | 'overdue' | 'completed';
const rank = { high: 0, medium: 1, low: 2 };

export default function Tasks() {
  const { data, create } = useStore();
  const [view, setView] = useState<View>('all');
  const [query, setQuery] = useState('');
  const [priority, setPriority] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState<'date' | 'priority'>('date');
  const [editing, setEditing] = useState<Partial<Task> | null>(null);
  const [quick, setQuick] = useState('');
  const today = todayKey();

  const inView: Record<View, (t: Task) => boolean> = {
    all: () => true,
    today: (t) => t.due_date === today || t.completed_on === today,
    upcoming: (t) => !t.completed_on && t.due_date > today,
    overdue: (t) => !t.completed_on && t.due_date !== '' && t.due_date < today,
    completed: (t) => !!t.completed_on,
  };
  const q = query.trim().toLowerCase();
  const list = data.tasks
    .filter(inView[view])
    .filter((t) => !priority || t.priority === priority)
    .filter((t) => !status || (status === 'done') === !!t.completed_on)
    .filter((t) => !q || [t.title, t.description, t.category, ...t.tags].join(' ').toLowerCase().includes(q))
    .sort((a, b) => {
      const byDate = (a.due_date || '9999').localeCompare(b.due_date || '9999') || a.start_time.localeCompare(b.start_time);
      const byPriority = rank[a.priority] - rank[b.priority];
      return Number(!!a.completed_on) - Number(!!b.completed_on) || (sort === 'date' ? byDate || byPriority : byPriority || byDate);
    });
  const overdue = data.tasks.filter(inView.overdue).length;

  return (
    <>
      <PageHead title="Tasks" sub="Everything on your mind, in one list.">
        <button className="btn primary" onClick={() => setEditing({ due_date: view === 'today' ? today : '' })}><Plus size={16} />New task</button>
      </PageHead>
      <Tabs value={view} onChange={setView} options={[['all', 'All'], ['today', 'Today'], ['upcoming', 'Upcoming'], ['overdue', `Overdue${overdue ? ` (${overdue})` : ''}`], ['completed', 'Completed']]} />
      <div className="filters">
        <label className="search"><Search size={16} /><input placeholder="Search tasks" aria-label="Search tasks" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
        <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Any status</option><option value="open">Open</option><option value="done">Done</option>
        </select>
        <select aria-label="Filter by priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="">Any priority</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
        </select>
        <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as 'date' | 'priority')}>
          <option value="date">Sort by date</option><option value="priority">Sort by priority</option>
        </select>
      </div>
      <Card>
        <form className="quick" onSubmit={async (e) => {
          e.preventDefault();
          if (quick.trim() && await create('tasks', { title: quick, due_date: view === 'today' ? today : '' })) setQuick('');
        }}>
          <input value={quick} onChange={(e) => setQuick(e.target.value)} placeholder="Quick add a task and press Enter" aria-label="Quick add task" maxLength={200} />
          <button className="icon-btn" aria-label="Add task"><Plus size={18} /></button>
        </form>
        {list.map((t) => <TaskRow key={t.id} task={t} today={today} onEdit={setEditing} />)}
        {!list.length && <Empty>{data.tasks.length ? 'No tasks match this view.' : 'Your list is clear.'}</Empty>}
      </Card>
      {editing && <TaskModal task={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
