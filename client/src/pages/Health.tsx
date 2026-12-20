import { useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react';
import { useStore } from '../lib/store.tsx';
import { addDays, format, friendly, todayKey } from '../lib/dates.ts';
import { Card, Field, PageHead, Progress } from '../components/ui.tsx';
import type { Health as Log } from '../lib/types.ts';

const blank = { water: 0, sleep_hours: 0, exercise_minutes: 0, workout: '', weight: 0 };

function Day({ date, log }: { date: string; log?: Log }) {
  const { data, save, toast } = useStore();
  const current = log ? { water: log.water, sleep_hours: log.sleep_hours, exercise_minutes: log.exercise_minutes, workout: log.workout, weight: log.weight } : blank;
  const [v, setV] = useState({
    sleep_hours: current.sleep_hours || '', exercise_minutes: current.exercise_minutes || '', weight: current.weight || '', workout: current.workout,
  });
  const goal = data.user.water_goal;
  const water = (n: number) => void save('health', { date, ...current, water: Math.max(0, Math.min(50, n)) });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });

  return (
    <div className="columns">
      <Card title="Water">
        <div className="water">
          <button className="icon-btn" onClick={() => water(current.water - 1)} aria-label="Remove a glass"><Minus size={20} /></button>
          <strong>{current.water}<small> / {goal} glasses</small></strong>
          <button className="icon-btn" onClick={() => water(current.water + 1)} aria-label="Add a glass"><Plus size={20} /></button>
        </div>
        <Progress value={Math.round((current.water / goal) * 100)} />
      </Card>
      <Card title="Sleep and movement">
        <form className="form" onSubmit={async (e) => {
          e.preventDefault();
          if (await save('health', {
            date, water: current.water, workout: v.workout, sleep_hours: Number(v.sleep_hours),
            exercise_minutes: Number(v.exercise_minutes), weight: Number(v.weight),
          })) toast('Saved');
        }}>
          <div className="grid2">
            <Field label="Sleep (hours)"><input type="number" min="0" max="24" step="0.25" value={v.sleep_hours} onChange={set('sleep_hours')} /></Field>
            <Field label="Exercise (minutes)"><input type="number" min="0" max="1440" step="1" value={v.exercise_minutes} onChange={set('exercise_minutes')} /></Field>
            <Field label="Weight (kg)"><input type="number" min="0" max="500" step="0.1" value={v.weight} onChange={set('weight')} /></Field>
          </div>
          <Field label="Workout or routine notes"><textarea rows={3} value={v.workout} onChange={set('workout')} /></Field>
          <button className="btn primary">Save</button>
        </form>
      </Card>
    </div>
  );
}

export default function Health() {
  const { data } = useStore();
  const today = todayKey();
  const [date, setDate] = useState(today);
  const week = Array.from({ length: 7 }, (_, i) => addDays(date, i - 6));
  const logs = week.map((d) => data.health.find((h) => h.date === d));
  return (
    <>
      <PageHead title="Health" sub={friendly(date)}>
        <button className="icon-btn" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day"><ChevronLeft size={18} /></button>
        <input type="date" aria-label="Date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        <button className="icon-btn" onClick={() => setDate(addDays(date, 1))} aria-label="Next day"><ChevronRight size={18} /></button>
      </PageHead>
      <Day key={date} date={date} log={data.health.find((h) => h.date === date)} />
      <Card title="Last 7 days">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Day</th><th>Water</th><th>Sleep</th><th>Exercise</th><th>Weight</th></tr></thead>
            <tbody>
              {week.map((d, i) => (
                <tr key={d}>
                  <td>{format(d, { weekday: 'short', day: 'numeric' })}</td>
                  <td>{logs[i]?.water || '–'}</td>
                  <td>{logs[i]?.sleep_hours ? `${logs[i]!.sleep_hours} h` : '–'}</td>
                  <td>{logs[i]?.exercise_minutes ? `${logs[i]!.exercise_minutes} min` : '–'}</td>
                  <td>{logs[i]?.weight ? `${logs[i]!.weight} kg` : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
