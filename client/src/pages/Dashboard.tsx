import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, Plus } from 'lucide-react';
import { useHabitDone, useStore } from '../lib/store.tsx';
import { addDays, format, friendly, todayKey, weekDays } from '../lib/dates.ts';
import { currentStreak, isScheduled } from '../lib/habits.ts';
import { Card, Empty, Progress, Ring, Tick } from '../components/ui.tsx';
import { EventModal, TaskModal, TaskRow } from '../components/forms.tsx';
import Timeline from '../components/Timeline.tsx';
import Scene, { type PartOfDay } from '../components/Scene.tsx';
import type { Event, Task } from '../lib/types.ts';

const messages = [
  'Small steps still count.', 'One thing at a time is enough.', 'Make room for what matters.',
  'Progress, not perfection.', 'A calm start goes a long way.', 'Be kind to the person doing the list.', 'Today is a fresh page.',
];
const rank = { high: 0, medium: 1, low: 2 };

export default function Dashboard() {
  const { data, toggleHabit } = useStore();
  const done = useHabitDone();
  const [task, setTask] = useState<Partial<Task> | null>(null);
  const [event, setEvent] = useState<Partial<Event> | null>(null);

  const today = todayKey();
  const hour = new Date().getHours();
  const part: PartOfDay = hour >= 5 && hour < 12 ? 'morning' : hour >= 12 && hour < 17 ? 'afternoon' : hour >= 17 && hour < 21 ? 'evening' : 'night';
  const greeting = part === 'morning' ? 'Good morning' : part === 'afternoon' ? 'Good afternoon' : hour >= 5 ? 'Good evening' : 'Still up';

  // "Today's tasks" = due today, overdue and still open, or finished today.
  const todays = data.tasks.filter((t) => (t.completed_on ? t.completed_on === today : t.due_date !== '' && t.due_date <= today));
  const completed = todays.filter((t) => t.completed_on).length;
  const habits = data.habits.filter((h) => isScheduled(h, today));
  const habitsDone = habits.filter((h) => done.get(h.id)?.has(today)).length;
  const total = todays.length + habits.length;
  const percent = total ? Math.round(((completed + habitsDone) / total) * 100) : 0;
  const events = data.events.filter((e) => e.date === today);
  const nowTime = new Date().toTimeString().slice(0, 5);
  const upcoming = data.events
    .filter((e) => (e.date === today ? e.end_time > nowTime : e.date > today && e.date <= addDays(today, 7)))
    .sort((a, b) => (a.date + a.start_time).localeCompare(b.date + b.start_time));

  const priorities = data.tasks
    .filter((t) => !t.completed_on || t.completed_on === today)
    .sort((a, b) => Number(!!a.completed_on) - Number(!!b.completed_on) || rank[a.priority] - rank[b.priority]
      || (a.due_date || '9999').localeCompare(b.due_date || '9999'))
    .slice(0, 6);
  const goals = data.goals.filter((g) => g.status === 'active').slice(0, 4);
  const milestones = data.milestones
    .filter((m) => !m.done && data.goals.some((g) => g.id === m.goal_id && g.status === 'active'))
    .sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999'))
    .slice(0, 3);
  const week = weekDays(today);

  return (
    <>
      <section className={`hero ${part}`}>
        <Scene part={part} />
        <div className="hero-text">
          <h1>{greeting}, {data.user.name.split(' ')[0]}</h1>
          <p>{format(today, { weekday: 'long', day: 'numeric', month: 'long' })} · {messages[new Date().getDay()]}</p>
        </div>
      </section>

      <Card className="overview">
        <Ring value={percent} />
        <div className="stats">
          {([['Tasks', todays.length], ['Completed', completed], ['Pending', todays.length - completed], ['Habits', `${habitsDone}/${habits.length}`], ['Upcoming', upcoming.length]] as const)
            .map(([label, value]) => <div className="stat" key={label}><strong>{value}</strong><span>{label}</span></div>)}
        </div>
      </Card>

      <div className="columns">
        <div className="stack">
          <Card title="Today's schedule" action={<button className="btn small" onClick={() => setEvent({ date: today })}><Plus size={15} />Event</button>}>
            <Timeline days={[today]} events={events} onEdit={setEvent} onCreate={setEvent} compact />
          </Card>
          {upcoming.length > 0 && (
            <Card title="Coming up">
              {upcoming.slice(0, 4).map((e) => (
                <button className="item item-main" key={e.id} onClick={() => setEvent(e)}>
                  <span>{e.title}</span><span className="meta"><em>{friendly(e.date)} {e.start_time}</em></span>
                </button>
              ))}
            </Card>
          )}
        </div>
        <div className="stack">
          <Card title="Priorities" action={<button className="btn small" onClick={() => setTask({ due_date: today, priority: 'high' })}><Plus size={15} />Task</button>}>
            {priorities.map((t) => <TaskRow key={t.id} task={t} today={today} onEdit={setTask} />)}
            {!priorities.length && <Empty>Nothing pressing. Add the one thing that would make today feel good.</Empty>}
          </Card>

          <Card title="Habits today" action={<Link to="/habits" className="link">All habits</Link>}>
            {habits.map((h) => {
              const set = done.get(h.id)!;
              return (
                <div className="item" key={h.id}>
                  <Tick on={set.has(today)} label={`Complete ${h.name}`} onClick={() => void toggleHabit(h.id, today)} />
                  <span className="grow">{h.icon} {h.name}
                    <span className="dots">{week.map((d) => <i key={d} title={d} className={set.has(d) ? `on ${h.color}` : isScheduled(h, d) ? '' : 'off'} />)}</span>
                  </span>
                  <span className="streak"><Flame size={14} />{currentStreak(h, set, today)}</span>
                </div>
              );
            })}
            {!habits.length && <Empty><Link to="/habits">Add a habit</Link> to start a streak.</Empty>}
          </Card>

          <Card title="Goals" action={<Link to="/goals" className="link">All goals</Link>}>
            {goals.map((g) => (
              <div className="goal-line" key={g.id}>
                <div className="row between"><span>{g.title}</span><em>{g.progress}%</em></div>
                <Progress value={g.progress} />
              </div>
            ))}
            {milestones.length > 0 && <h3>Next milestones</h3>}
            {milestones.map((m) => (
              <div className="row between small-text" key={m.id}><span>{m.title}</span><em>{m.due_date ? friendly(m.due_date) : 'No date'}</em></div>
            ))}
            {!goals.length && <Empty><Link to="/goals">Set a goal</Link> to see progress here.</Empty>}
          </Card>
        </div>
      </div>
      {task && <TaskModal task={task} onClose={() => setTask(null)} />}
      {event && <EventModal event={event} onClose={() => setEvent(null)} />}
    </>
  );
}
