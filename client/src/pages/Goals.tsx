import { useState } from 'react';
import { Pencil, Plus, X } from 'lucide-react';
import { useStore } from '../lib/store.tsx';
import { friendly, todayKey } from '../lib/dates.ts';
import { Card, Empty, Field, Form, Modal, PageHead, Progress, Tabs, Tick } from '../components/ui.tsx';
import type { Goal } from '../lib/types.ts';

const categories = ['personal', 'career', 'health', 'financial', 'learning', 'relationships'];

function GoalModal({ goal, onClose }: { goal: Partial<Goal>; onClose: () => void }) {
  const { create, update, remove } = useStore();
  const [v, setV] = useState({
    title: goal.title ?? '', description: goal.description ?? '', category: goal.category ?? 'personal',
    start_date: goal.start_date ?? todayKey(), target_date: goal.target_date ?? '',
    progress: goal.progress ?? 0, status: goal.status ?? 'active', notes: goal.notes ?? '',
  });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  return (
    <Modal title={goal.id ? 'Edit goal' : 'New goal'} onClose={onClose}>
      <Form onClose={onClose}
        onSubmit={() => (goal.id ? update('goals', goal.id, v) : create('goals', v))}
        onDelete={goal.id ? () => remove('goals', goal.id!) : undefined}>
        <Field label="Title"><input autoFocus required maxLength={200} value={v.title} onChange={set('title')} /></Field>
        <Field label="Description"><textarea rows={2} value={v.description} onChange={set('description')} /></Field>
        <div className="grid2">
          <Field label="Category"><select value={v.category} onChange={set('category')}>{categories.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Status">
            <select value={v.status} onChange={set('status')}><option value="active">Active</option><option value="paused">Paused</option><option value="achieved">Achieved</option></select>
          </Field>
          <Field label="Start date"><input type="date" value={v.start_date} onChange={set('start_date')} /></Field>
          <Field label="Target date"><input type="date" value={v.target_date} min={v.start_date} onChange={set('target_date')} /></Field>
        </div>
        <Field label={`Progress: ${v.progress}%`}><input type="range" min={0} max={100} step={5} value={v.progress} onChange={(e) => setV({ ...v, progress: Number(e.target.value) })} /></Field>
        <Field label="Notes"><textarea rows={3} value={v.notes} onChange={set('notes')} /></Field>
      </Form>
    </Modal>
  );
}

function GoalCard({ goal, onEdit }: { goal: Goal; onEdit: () => void }) {
  const { data, create, update, remove } = useStore();
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');
  const [slide, setSlide] = useState<number | null>(null);
  const milestones = data.milestones.filter((m) => m.goal_id === goal.id);
  const progress = slide ?? goal.progress;
  const commit = async () => {
    if (slide === null) return;
    await update('goals', goal.id, { progress: slide, status: slide === 100 ? 'achieved' : goal.status === 'achieved' ? 'active' : goal.status });
    setSlide(null);
  };

  return (
    <Card>
      <div className="row between">
        <span className="pill">{goal.category}</span>
        <button className="icon-btn" onClick={onEdit} aria-label={`Edit ${goal.title}`}><Pencil size={15} /></button>
      </div>
      <h3>{goal.title}</h3>
      {goal.description && <p className="soft">{goal.description}</p>}
      <p className="meta">
        <em>{goal.status}</em>
        {goal.target_date && <em>Target {friendly(goal.target_date)}</em>}
        {milestones.length > 0 && <em>{milestones.filter((m) => m.done).length}/{milestones.length} milestones</em>}
      </p>
      <div className="row between small-text"><span>Progress</span><em>{progress}%</em></div>
      <Progress value={progress} />
      <input type="range" aria-label={`Progress for ${goal.title}`} min={0} max={100} step={5} value={progress}
        onChange={(e) => setSlide(Number(e.target.value))} onPointerUp={() => void commit()} onKeyUp={() => void commit()} />
      {milestones.map((m) => (
        <div className="item" key={m.id}>
          <Tick on={m.done} label={`Complete ${m.title}`} onClick={() => void update('milestones', m.id, { done: !m.done })} />
          <span className={`grow ${m.done ? 'struck' : ''}`}>{m.title}</span>
          {m.due_date && <span className="meta"><em>{friendly(m.due_date)}</em></span>}
          <button className="icon-btn" onClick={() => void remove('milestones', m.id)} aria-label={`Remove ${m.title}`}><X size={14} /></button>
        </div>
      ))}
      <form className="quick" onSubmit={async (e) => {
        e.preventDefault();
        if (title.trim() && await create('milestones', { goal_id: goal.id, title, due_date: due })) { setTitle(''); setDue(''); }
      }}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a milestone" aria-label="Milestone title" maxLength={200} />
        <input type="date" className="date-small" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Milestone date" />
        <button className="icon-btn" aria-label="Add milestone"><Plus size={18} /></button>
      </form>
      {goal.notes && <p className="note">{goal.notes}</p>}
    </Card>
  );
}

export default function Goals() {
  const { data } = useStore();
  const [status, setStatus] = useState<Goal['status']>('active');
  const [category, setCategory] = useState('');
  const [editing, setEditing] = useState<Partial<Goal> | null>(null);
  const list = data.goals.filter((g) => g.status === status && (!category || g.category === category));
  return (
    <>
      <PageHead title="Goals" sub="Where you are heading, one milestone at a time.">
        <button className="btn primary" onClick={() => setEditing({})}><Plus size={16} />New goal</button>
      </PageHead>
      <div className="row wrap between">
        <Tabs value={status} onChange={setStatus} options={[['active', 'Active'], ['paused', 'Paused'], ['achieved', 'Achieved']]} />
        <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>{categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <div className="cards">{list.map((g) => <GoalCard key={g.id} goal={g} onEdit={() => setEditing(g)} />)}</div>
      {!list.length && <Card><Empty>No {status} goals here yet.</Empty></Card>}
      {editing && <GoalModal goal={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
