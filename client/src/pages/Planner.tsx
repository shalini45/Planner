import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import { useHabitDone, useStore } from '../lib/store.tsx';
import { addDays, addMonths, format, friendly, short, todayKey, weekDays, weekStart } from '../lib/dates.ts';
import { completionRate } from '../lib/habits.ts';
import { Card, Checklist, Empty, PageHead, Progress, Tabs, Tick } from '../components/ui.tsx';
import { TaskModal } from '../components/forms.tsx';
import type { Plan, Task } from '../lib/types.ts';

const empty = { priorities: [], goals: [], reflection: '', wins: '', improvements: '' };

function Note({ label, value, onSave }: { label: string; value: string; onSave: (v: string) => void }) {
  const [text, setText] = useState(value);
  return (
    <label className="field"><span>{label}</span>
      <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} onBlur={() => text !== value && onSave(text)} />
    </label>
  );
}

export default function Planner() {
  const { data, save, create, update, remove } = useStore();
  const done = useHabitDone();
  const today = todayKey();
  const [kind, setKind] = useState<'week' | 'month'>('week');
  const [week, setWeek] = useState(weekStart(today));
  const [month, setMonth] = useState(today.slice(0, 7));
  const [task, setTask] = useState<Partial<Task> | null>(null);
  const [date, setDate] = useState({ title: '', date: '' });

  const period = kind === 'week' ? week : month;
  const stored = data.plans.find((p) => p.kind === kind && p.period === period);
  const plan = stored ?? { ...empty, kind, period };
  const set = (patch: Partial<Plan>) => {
    const { priorities, goals, reflection, wins, improvements } = plan;
    void save('plans', { kind, period, priorities, goals, reflection, wins, improvements, ...patch });
  };
  const move = (n: number) => (kind === 'week' ? setWeek(addDays(week, 7 * n)) : setMonth(addMonths(month, n)));

  const days = weekDays(week);
  const range: [string, string] = kind === 'week' ? [days[0], days[6]] : [`${month}-01`, addDays(`${addMonths(month, 1)}-01`, -1)];
  const habitEnd = range[1] < today ? range[1] : today;
  const dates = data.important_dates.filter((d) => d.date.startsWith(month)).sort((a, b) => a.date.localeCompare(b.date));

  return (
    <>
      <PageHead title="Planner" sub={kind === 'week' ? `Week of ${short(days[0])} – ${short(days[6])}` : format(month, { month: 'long', year: 'numeric' })}>
        <Tabs value={kind} onChange={setKind} options={[['week', 'Weekly'], ['month', 'Monthly']]} />
        <button className="icon-btn" onClick={() => move(-1)} aria-label="Previous"><ChevronLeft size={18} /></button>
        <button className="btn small" onClick={() => { setWeek(weekStart(today)); setMonth(today.slice(0, 7)); }}>Now</button>
        <button className="icon-btn" onClick={() => move(1)} aria-label="Next"><ChevronRight size={18} /></button>
      </PageHead>

      <div className="cards">
        <Card title={kind === 'week' ? 'Weekly priorities' : 'Monthly priorities'}>
          <Checklist key={period} items={plan.priorities} onChange={(priorities) => set({ priorities })} placeholder="Add a priority" />
        </Card>
        <Card title={kind === 'week' ? 'Weekly goals' : 'Monthly goals'}>
          <Checklist key={period} items={plan.goals} onChange={(goals) => set({ goals })} placeholder="Add a goal" />
        </Card>
        <Card title="Habit progress">
          {data.habits.map((h) => {
            const value = completionRate(h, done.get(h.id)!, range[0], habitEnd);
            return (
              <div className="goal-line" key={h.id}>
                <div className="row between"><span>{h.icon} {h.name}</span><em>{value}%</em></div>
                <Progress value={value} />
              </div>
            );
          })}
          {!data.habits.length && <Empty>No habits to track yet.</Empty>}
        </Card>
        {kind === 'month' && (
          <Card title="Important dates">
            {dates.map((d) => (
              <div className="item" key={d.id}>
                <span className="grow">{d.title}</span><span className="meta"><em>{friendly(d.date)}</em></span>
                <button className="icon-btn" onClick={() => void remove('important_dates', d.id)} aria-label={`Remove ${d.title}`}><X size={14} /></button>
              </div>
            ))}
            <form className="quick" onSubmit={async (e) => {
              e.preventDefault();
              if (date.title.trim() && date.date && await create('important_dates', date)) setDate({ title: '', date: '' });
            }}>
              <input value={date.title} onChange={(e) => setDate({ ...date, title: e.target.value })} placeholder="Birthday, deadline…" aria-label="Date title" maxLength={200} required />
              <input type="date" className="date-small" value={date.date} onChange={(e) => setDate({ ...date, date: e.target.value })} aria-label="Date" required />
              <button className="icon-btn" aria-label="Add date"><Plus size={18} /></button>
            </form>
          </Card>
        )}
      </div>

      {kind === 'week' && (
        <Card title="Tasks by day">
          <div className="week-plan">
            {days.map((d) => (
              <div key={d} className={`plan-day ${d === today ? 'today' : ''}`}>
                <div className="row between">
                  <h3>{format(d, { weekday: 'short', day: 'numeric' })}</h3>
                  <button className="icon-btn" onClick={() => setTask({ due_date: d })} aria-label={`Add task on ${d}`}><Plus size={15} /></button>
                </div>
                {data.tasks.filter((t) => t.due_date === d).map((t) => (
                  <div className="item" key={t.id}>
                    <Tick on={!!t.completed_on} label={`Complete ${t.title}`} onClick={() => void update('tasks', t.id, { completed_on: t.completed_on ? '' : today })} />
                    <button className={`item-main ${t.completed_on ? 'struck' : ''}`} onClick={() => setTask(t)}>{t.title}</button>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card title={kind === 'week' ? 'Weekly reflection' : 'Monthly reflection'}>
        <div className="cards" key={`${kind}${period}`}>
          <Note label="Reflection" value={plan.reflection} onSave={(reflection) => set({ reflection })} />
          <Note label="Wins" value={plan.wins} onSave={(wins) => set({ wins })} />
          <Note label="Improvements" value={plan.improvements} onSave={(improvements) => set({ improvements })} />
        </div>
      </Card>
      {task && <TaskModal task={task} onClose={() => setTask(null)} />}
    </>
  );
}
