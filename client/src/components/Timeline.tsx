// Hour grid for one or more days. Click a slot to add; drag an event to reschedule.
import { useEffect, useRef } from 'react';
import { useStore } from '../lib/store.tsx';
import { format, fromMinutes, minutes, todayKey } from '../lib/dates.ts';
import type { Event } from '../lib/types.ts';

const HOUR = 48;

/** Places overlapping events side by side. */
function layout(events: Event[]) {
  const sorted = [...events].sort((a, b) => a.start_time.localeCompare(b.start_time));
  const out: { e: Event; col: number; cols: number }[] = [];
  let group: { e: Event; col: number; cols: number }[] = [];
  let ends: number[] = [];
  let groupEnd = 0;
  const flush = () => { group.forEach((g) => { g.cols = ends.length; }); out.push(...group); group = []; ends = []; };
  for (const e of sorted) {
    const start = minutes(e.start_time);
    if (start >= groupEnd) flush();
    let col = ends.findIndex((end) => end <= start);
    if (col < 0) col = ends.length;
    ends[col] = minutes(e.end_time);
    groupEnd = Math.max(groupEnd, ends[col]);
    group.push({ e, col, cols: 1 });
  }
  flush();
  return out;
}

export default function Timeline({ days, events, onEdit, onCreate, compact }: {
  days: string[]; events: Event[]; compact?: boolean; onEdit: (e: Event) => void; onCreate: (e: Partial<Event>) => void;
}) {
  const { update } = useStore();
  const visible = events.filter((e) => days.includes(e.date));
  const first = Math.min(compact ? 7 : 6, ...visible.map((e) => Math.floor(minutes(e.start_time) / 60)));
  const last = Math.max(22, ...visible.map((e) => Math.ceil(minutes(e.end_time) / 60)));
  const hours = Array.from({ length: last - first }, (_, i) => first + i);
  const today = todayKey();
  const now = new Date().getHours() * 60 + new Date().getMinutes();
  const slot = (start: number) => ({ start_time: fromMinutes(start), end_time: fromMinutes(Math.min(start + 60, 1439)) });

  // Open the grid at the next thing happening, not at dawn.
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const todays = visible.filter((e) => e.date === today && minutes(e.end_time) > now).map((e) => minutes(e.start_time));
    const focus = days.includes(today) ? Math.min(now, ...todays) : Math.min(8 * 60, ...visible.map((e) => minutes(e.start_time)));
    scroller.current!.scrollTop = Math.max(0, ((focus - first * 60) / 60 - 1) * HOUR);
  }, [days.join()]);

  return (
    <div ref={scroller} className={`timeline ${compact ? 'compact' : ''}`}>
      <div className="tl-inner" style={{ minWidth: days.length > 1 ? 640 : undefined }}>
        {days.length > 1 && (
          <div className="tl-head">
            {days.map((d) => <div key={d} className={d === today ? 'today' : ''}>{format(d, { weekday: 'short', day: 'numeric' })}</div>)}
          </div>
        )}
        <div className="tl-body" style={{ height: hours.length * HOUR }}>
          <div className="tl-hours">{hours.map((h) => <span key={h} style={{ height: HOUR }}>{String(h).padStart(2, '0')}:00</span>)}</div>
          {days.map((day) => (
            <div className="tl-day" key={day}>
              {hours.map((h) => (
                <button key={h} className="tl-slot" style={{ height: HOUR }} aria-label={`Add event on ${day} at ${h}:00`}
                  onClick={() => onCreate({ date: day, ...slot(h * 60) })}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    const moved = visible.find((x) => x.id === Number(e.dataTransfer.getData('event')))
                      ?? events.find((x) => x.id === Number(e.dataTransfer.getData('event')));
                    if (!moved) return;
                    const length = minutes(moved.end_time) - minutes(moved.start_time);
                    const start = h * 60;
                    void update('events', moved.id, { date: day, start_time: fromMinutes(start), end_time: fromMinutes(Math.min(start + length, 1439)) });
                  }} />
              ))}
              {layout(visible.filter((e) => e.date === day)).map(({ e, col, cols }) => (
                <button key={e.id} className="tl-event" draggable onClick={() => onEdit(e)}
                  onDragStart={(d) => d.dataTransfer.setData('event', String(e.id))}
                  style={{
                    top: ((minutes(e.start_time) - first * 60) / 60) * HOUR,
                    height: Math.max(22, ((minutes(e.end_time) - minutes(e.start_time)) / 60) * HOUR - 2),
                    left: `${(col / cols) * 100}%`, width: `calc(${100 / cols}% - 4px)`,
                  }}>
                  <strong>{e.title}</strong><span>{e.start_time}–{e.end_time}{e.category && ` · ${e.category}`}</span>
                </button>
              ))}
              {day === today && now >= first * 60 && now <= last * 60 && <div className="tl-now" style={{ top: ((now - first * 60) / 60) * HOUR }} />}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
