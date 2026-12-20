import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useStore } from '../lib/store.tsx';
import { addDays, addMonths, format, monthGrid, short, todayKey, weekDays } from '../lib/dates.ts';
import { Card, PageHead, Tabs } from '../components/ui.tsx';
import { EventModal } from '../components/forms.tsx';
import Timeline from '../components/Timeline.tsx';
import type { Event } from '../lib/types.ts';

type View = 'month' | 'week' | 'day';

export default function Calendar() {
  const { data, update } = useStore();
  const today = todayKey();
  const [view, setView] = useState<View>('month');
  const [cursor, setCursor] = useState(today);
  const [editing, setEditing] = useState<Partial<Event> | null>(null);
  const month = cursor.slice(0, 7);
  const days = view === 'week' ? weekDays(cursor) : [cursor];

  const move = (n: number) => setCursor(view === 'month' ? `${addMonths(month, n)}-01` : addDays(cursor, view === 'week' ? 7 * n : n));
  const label = view === 'month' ? format(cursor, { month: 'long', year: 'numeric' })
    : view === 'week' ? `${short(days[0])} – ${short(days[6])}`
      : format(cursor, { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <PageHead title="Calendar" sub="Drag an event to move it.">
        <Tabs value={view} onChange={setView} options={[['month', 'Month'], ['week', 'Week'], ['day', 'Day']]} />
        <button className="btn primary" onClick={() => setEditing({ date: cursor })}><Plus size={16} />New event</button>
      </PageHead>
      <Card>
        <div className="row between cal-bar">
          <h2>{label}</h2>
          <div className="row">
            <button className="icon-btn" onClick={() => move(-1)} aria-label="Previous"><ChevronLeft size={18} /></button>
            <button className="btn small" onClick={() => setCursor(today)}>Today</button>
            <button className="icon-btn" onClick={() => move(1)} aria-label="Next"><ChevronRight size={18} /></button>
          </div>
        </div>
        {view === 'month' ? (
          <div className="month">
            {weekDays(today).map((d) => <div className="dow" key={d}>{format(d, { weekday: 'short' })}</div>)}
            {monthGrid(month).map((d) => {
              const events = data.events.filter((e) => e.date === d).sort((a, b) => a.start_time.localeCompare(b.start_time));
              return (
                <div key={d} className={`cell ${d.startsWith(month) ? '' : 'dim'} ${d === today ? 'today' : ''}`}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => { const id = Number(e.dataTransfer.getData('event')); if (id) void update('events', id, { date: d }); }}>
                  <button className="day-num" onClick={() => { setCursor(d); setView('day'); }} aria-label={`Open ${d}`}>{Number(d.slice(8))}</button>
                  {events.slice(0, 3).map((e) => (
                    <button key={e.id} className="chip" draggable onDragStart={(x) => x.dataTransfer.setData('event', String(e.id))} onClick={() => setEditing(e)}>
                      <b>{e.start_time}</b> {e.title}
                    </button>
                  ))}
                  {events.length > 3 && <button className="link" onClick={() => { setCursor(d); setView('day'); }}>+{events.length - 3} more</button>}
                  <button className="cell-add" aria-label={`Add event on ${d}`} onClick={() => setEditing({ date: d })} />
                </div>
              );
            })}
          </div>
        ) : (
          <Timeline days={days} events={data.events} onEdit={setEditing} onCreate={setEditing} />
        )}
      </Card>
      {editing && <EventModal event={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
