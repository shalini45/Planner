import { useState } from 'react';
import { ChevronLeft, ChevronRight, Flame, Pencil, Plus } from 'lucide-react';
import { useHabitDone, useStore } from '../lib/store.tsx';
import { addDays, addMonths, format, monthGrid, short, todayKey, weekDays, weekday } from '../lib/dates.ts';
import { completionRate, currentStreak, isScheduled, longestStreak } from '../lib/habits.ts';
import { Card, Empty, Field, Form, Modal, PageHead, Tabs } from '../components/ui.tsx';
import type { Color, Habit } from '../lib/types.ts';

const colors: Color[] = ['sage', 'sky', 'peach', 'lilac', 'rose', 'sand'];
const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const order = [1, 2, 3, 4, 5, 6, 0];
const everyDay = [0, 1, 2, 3, 4, 5, 6];
const examples: [string, string, Color][] = [
  ['🌅', 'Wake up early', 'peach'], ['🏃', 'Exercise', 'sage'], ['💧', 'Drink enough water', 'sky'],
  ['📖', 'Read', 'sand'], ['✏️', 'Study', 'lilac'], ['🧴', 'Skincare', 'rose'], ['🌙', 'Sleep on time', 'lilac'],
];

function HabitModal({ habit, onClose }: { habit: Partial<Habit>; onClose: () => void }) {
  const { create, update, remove } = useStore();
  const [v, setV] = useState({
    name: habit.name ?? '', icon: habit.icon ?? '🌱', color: habit.color ?? 'sage',
    days: habit.days ?? everyDay, start_date: habit.start_date ?? todayKey(),
  });
  const daily = v.days.length === 7;
  return (
    <Modal title={habit.id ? 'Edit habit' : 'New habit'} onClose={onClose}>
      <Form onClose={onClose}
        onSubmit={() => (habit.id ? update('habits', habit.id, v) : create('habits', v))}
        onDelete={habit.id ? () => remove('habits', habit.id!) : undefined}>
        <Field label="Name"><input autoFocus required maxLength={200} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
        <div className="grid2">
          <Field label="Icon (emoji)"><input maxLength={8} value={v.icon} onChange={(e) => setV({ ...v, icon: e.target.value })} /></Field>
          <Field label="Start date"><input type="date" required value={v.start_date} onChange={(e) => setV({ ...v, start_date: e.target.value })} /></Field>
        </div>
        <Field label="Frequency">
          <select value={daily ? 'daily' : 'some'} onChange={(e) => setV({ ...v, days: e.target.value === 'daily' ? everyDay : [1, 2, 3, 4, 5] })}>
            <option value="daily">Every day</option><option value="some">Selected weekdays</option>
          </select>
        </Field>
        <div className="row wrap" role="group" aria-label="Weekdays">
          {order.map((d) => (
            <button type="button" key={d} aria-pressed={v.days.includes(d)} className={`day-pick ${v.days.includes(d) ? 'on' : ''}`}
              onClick={() => setV({ ...v, days: v.days.includes(d) ? v.days.filter((x) => x !== d) : [...v.days, d] })}>{dayNames[d]}</button>
          ))}
        </div>
        <div className="row" role="group" aria-label="Colour">
          {colors.map((c) => <button type="button" key={c} aria-label={c} aria-pressed={v.color === c} className={`swatch ${c} ${v.color === c ? 'on' : ''}`} onClick={() => setV({ ...v, color: c })} />)}
        </div>
      </Form>
    </Modal>
  );
}

export default function Habits() {
  const { data, create, toggleHabit } = useStore();
  const done = useHabitDone();
  const today = todayKey();
  const [view, setView] = useState<'week' | 'month'>('week');
  const [cursor, setCursor] = useState(today);
  const [editing, setEditing] = useState<Partial<Habit> | null>(null);
  const days = weekDays(cursor);
  const month = cursor.slice(0, 7);
  const move = (n: number) => setCursor(view === 'week' ? addDays(cursor, 7 * n) : `${addMonths(month, n)}-01`);
  const missing = examples.filter(([, name]) => !data.habits.some((h) => h.name === name));

  const box = (h: Habit, d: string, label: string) => (
    <button key={d} disabled={d > today} aria-pressed={done.get(h.id)!.has(d)} aria-label={`${h.name} on ${d}`} title={d}
      className={`day-box ${h.color} ${done.get(h.id)!.has(d) ? 'on' : ''} ${isScheduled(h, d) ? '' : 'off'} ${d === today ? 'today' : ''}`}
      onClick={() => void toggleHabit(h.id, d)}>{label}</button>
  );

  return (
    <>
      <PageHead title="Habits" sub="Show up gently. Streaks only count your scheduled days.">
        <Tabs value={view} onChange={setView} options={[['week', 'Week'], ['month', 'Month']]} />
        <button className="btn primary" onClick={() => setEditing({})}><Plus size={16} />New habit</button>
      </PageHead>
      {data.habits.length > 0 && (
        <div className="row between cal-bar">
          <h2>{view === 'week' ? `${short(days[0])} – ${short(days[6])}` : format(cursor, { month: 'long', year: 'numeric' })}</h2>
          <div className="row">
            <button className="icon-btn" onClick={() => move(-1)} aria-label="Previous"><ChevronLeft size={18} /></button>
            <button className="btn small" onClick={() => setCursor(today)}>Today</button>
            <button className="icon-btn" onClick={() => move(1)} aria-label="Next"><ChevronRight size={18} /></button>
          </div>
        </div>
      )}
      <div className={view === 'month' ? 'cards' : 'stack'}>
        {data.habits.map((h) => {
          const set = done.get(h.id)!;
          return (
            <Card key={h.id} className="habit">
              <div className="row between">
                <h3>{h.icon} {h.name}</h3>
                <button className="icon-btn" onClick={() => setEditing(h)} aria-label={`Edit ${h.name}`}><Pencil size={15} /></button>
              </div>
              <p className="meta">
                <em>{h.days.length === 7 ? 'Every day' : order.filter((d) => h.days.includes(d)).map((d) => dayNames[d]).join(', ')}</em>
                <em className="streak"><Flame size={13} />{currentStreak(h, set, today)} now</em>
                <em>Best {longestStreak(h, set, today)}</em>
                <em>30 days: {completionRate(h, set, addDays(today, -29), today)}%</em>
              </p>
              {view === 'week'
                ? <div className="week-boxes">{days.map((d) => box(h, d, `${dayNames[weekday(d)][0]}\n${Number(d.slice(8))}`))}</div>
                : <div className="month-boxes">{monthGrid(month).map((d) => (d.startsWith(month) ? box(h, d, String(Number(d.slice(8)))) : <span key={d} />))}</div>}
            </Card>
          );
        })}
      </div>
      {!data.habits.length && <Card><Empty>No habits yet. Create your own or start from an example below.</Empty></Card>}
      {missing.length > 0 && (
        <Card title="Ideas to start from">
          <div className="row wrap">
            {missing.map(([icon, name, color]) => (
              <button key={name} className="btn small" onClick={() => void create('habits', { name, icon, color, days: everyDay, start_date: today })}>{icon} {name}<Plus size={13} /></button>
            ))}
          </div>
        </Card>
      )}
      {editing && <HabitModal habit={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
