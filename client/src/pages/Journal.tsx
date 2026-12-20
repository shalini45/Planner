import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { useStore } from '../lib/store.tsx';
import { addDays, format, todayKey } from '../lib/dates.ts';
import { Card, Empty, Field, PageHead } from '../components/ui.tsx';
import type { Journal as Entry, Mood } from '../lib/types.ts';

const moods: [Mood, string, string][] = [['great', '😄', 'Great'], ['good', '🙂', 'Good'], ['okay', '😐', 'Okay'], ['low', '😕', 'Low'], ['rough', '😣', 'Rough']];
const prompts = [
  ['went_well', 'What went well today?'], ['improve', 'What could be improved?'], ['gratitude', 'Things I am grateful for'],
  ['lessons', 'Lessons learned'], ['tomorrow', "Tomorrow's priorities"],
] as const;
const blank = { mood: '' as Mood, went_well: '', improve: '', gratitude: '', lessons: '', tomorrow: '' };
const pick = (e?: Entry) => (e ? { mood: e.mood, went_well: e.went_well, improve: e.improve, gratitude: e.gratitude, lessons: e.lessons, tomorrow: e.tomorrow } : blank);

function Editor({ date, entry }: { date: string; entry?: Entry }) {
  const { save } = useStore();
  const [v, setV] = useState(pick(entry));
  const [state, setState] = useState<'saved' | 'dirty' | 'saving'>('saved');
  const dirty = JSON.stringify(v) !== JSON.stringify(pick(entry));

  const commit = async () => {
    setState('saving');
    setState((await save('journal', { date, ...v })) ? 'saved' : 'dirty');
  };
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    // Autosave after a pause in typing.
    const t = setTimeout(() => void commit(), 1500);
    return () => { clearTimeout(t); window.removeEventListener('beforeunload', warn); };
  }, [v, dirty]);

  return (
    <Card>
      <div className="moods" role="group" aria-label="Mood">
        {moods.map(([id, icon, label]) => (
          <button key={id} aria-pressed={v.mood === id} className={v.mood === id ? 'on' : ''} onClick={() => setV({ ...v, mood: v.mood === id ? '' : id })}>
            <span>{icon}</span>{label}
          </button>
        ))}
      </div>
      <div className="form">
        {prompts.map(([key, label]) => (
          <Field key={key} label={label}>
            <textarea rows={3} value={v[key]} onChange={(e) => setV({ ...v, [key]: e.target.value })} onBlur={() => dirty && void commit()} />
          </Field>
        ))}
        <div className="row between">
          <span className="soft" aria-live="polite">{state === 'saving' ? 'Saving…' : dirty ? 'Unsaved changes' : entry ? 'Saved' : 'Not written yet'}</span>
          <button className="btn primary" onClick={() => void commit()}>Save entry</button>
        </div>
      </div>
    </Card>
  );
}

export default function Journal() {
  const { data } = useStore();
  const [params, setParams] = useSearchParams();
  const today = todayKey();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date') ?? '') ? params.get('date')! : today;
  const go = (d: string) => d && setParams({ date: d });
  const entries = [...data.journal].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <PageHead title="Journal" sub={format(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}>
        <button className="icon-btn" onClick={() => go(addDays(date, -1))} aria-label="Previous day"><ChevronLeft size={18} /></button>
        <input type="date" aria-label="Entry date" value={date} onChange={(e) => go(e.target.value)} />
        <button className="icon-btn" onClick={() => go(addDays(date, 1))} aria-label="Next day"><ChevronRight size={18} /></button>
      </PageHead>
      <div className="columns wide-left">
        <Editor key={date} date={date} entry={data.journal.find((e) => e.date === date)} />
        <Card title="Past entries" action={<Lock size={15} />}>
          {entries.map((e) => (
            <button key={e.date} className={`item item-main ${e.date === date ? 'selected' : ''}`} onClick={() => go(e.date)}>
              <span>{moods.find((m) => m[0] === e.mood)?.[1] ?? '📝'} {format(e.date, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              <span className="meta clip">{e.went_well || e.gratitude || e.lessons}</span>
            </button>
          ))}
          {!entries.length && <Empty>Only you can see what you write here.</Empty>}
        </Card>
      </div>
    </>
  );
}
