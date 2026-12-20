import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Data, User } from './types.ts';

export async function api<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: method === 'GET' ? undefined : { 'Content-Type': 'application/json' },
      body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
    });
  } catch {
    throw new Error('Cannot reach the server');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.error ?? 'Request failed'), { status: res.status });
  return json as T;
}

type Collection = 'tasks' | 'events' | 'habits' | 'goals' | 'milestones' | 'important_dates' | 'transactions';
type Keyed = 'journal' | 'plans' | 'health';
type Row<C extends Collection | Keyed> = Data[C][number];

interface Store {
  data: Data;
  create<C extends Collection>(c: C, value: Partial<Row<C>>): Promise<boolean>;
  update<C extends Collection>(c: C, id: number, patch: Partial<Row<C>>): Promise<boolean>;
  remove(c: Collection, id: number): Promise<boolean>;
  save<C extends Keyed>(c: C, value: Partial<Row<C>>): Promise<boolean>;
  toggleHabit(habitId: number, date: string): Promise<boolean>;
  updateUser(patch: Partial<User>): Promise<boolean>;
  reload(): Promise<void>;
  toast(message: string): void;
}

const Context = createContext<Store | null>(null);
export const useStore = () => useContext(Context)!;

const KEYS: Record<Keyed, string[]> = { journal: ['date'], plans: ['kind', 'period'], health: ['date'] };

export function StoreProvider({ children, signedOut }: { children: ReactNode; signedOut: ReactNode }) {
  const [data, setData] = useState<Data | null>(null);
  const [status, setStatus] = useState<'loading' | 'out' | 'in' | 'error'>('loading');
  const [message, setMessage] = useState('');

  const reload = useCallback(async () => {
    try {
      setData(await api<Data>('GET', '/data'));
      setStatus('in');
    } catch (e) {
      setData(null);
      setStatus((e as { status?: number }).status === 401 ? 'out' : 'error');
    }
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(''), 4000);
    return () => clearTimeout(t);
  }, [message]);

  const actions = useMemo(() => {
    // Runs a request; on failure shows the reason and returns false so forms stay open.
    const run = async (work: () => Promise<void>) => {
      try {
        await work();
        return true;
      } catch (e) {
        if ((e as { status?: number }).status === 401) await reload();
        setMessage((e as Error).message);
        return false;
      }
    };
    const patchList = (key: keyof Data, fn: (list: any[]) => any[]) =>
      setData((d) => d && ({ ...d, [key]: fn(d[key] as any[]) }));

    return {
      reload,
      toast: setMessage,
      create: (c: Collection, value: object) => run(async () => {
        const row = await api('POST', `/${c}`, value);
        patchList(c, (l) => [...l, row]);
      }),
      update: (c: Collection, id: number, patch: object) => run(async () => {
        const row = await api('PATCH', `/${c}/${id}`, patch);
        patchList(c, (l) => l.map((r) => (r.id === id ? row : r)));
      }),
      remove: (c: Collection, id: number) => run(async () => {
        await api('DELETE', `/${c}/${id}`);
        patchList(c, (l) => l.filter((r) => r.id !== id));
        if (c === 'habits') patchList('habit_logs', (l) => l.filter((r) => r.habit_id !== id));
        if (c === 'goals') patchList('milestones', (l) => l.filter((r) => r.goal_id !== id));
      }),
      save: (c: Keyed, value: any) => run(async () => {
        const row = await api<any>('PUT', `/${c}`, value);
        patchList(c, (l) => [...l.filter((r) => !KEYS[c].every((k) => r[k] === row[k])), row]);
      }),
      updateUser: (patch: Partial<User>) => run(async () => {
        const user = await api<User>('PATCH', '/settings', patch);
        setData((d) => d && ({ ...d, user }));
      }),
    };
  }, [reload]);

  const toggleHabit = useCallback(async (habitId: number, date: string) => {
    const done = data?.habit_logs.some((l) => l.habit_id === habitId && l.date === date);
    try {
      await api('PUT', '/habit_logs', { habit_id: habitId, date, done: !done });
      setData((d) => {
        if (!d) return d;
        const rest = d.habit_logs.filter((l) => !(l.habit_id === habitId && l.date === date));
        return { ...d, habit_logs: done ? rest : [...rest, { habit_id: habitId, date }] };
      });
      return true;
    } catch (e) {
      setMessage((e as Error).message);
      return false;
    }
  }, [data]);

  let body: ReactNode;
  if (status === 'loading') body = <div className="splash">Opening your planner…</div>;
  else if (status === 'error') {
    body = <div className="splash">Cannot reach the server.<button className="btn" onClick={() => void reload()}>Try again</button></div>;
  } else if (status === 'out' || !data) body = signedOut;
  else body = children;

  return (
    <Context.Provider value={{ data: data!, toggleHabit, ...actions } as Store}>
      {body}
      {message && <div className="toast" role="alert">{message}</div>}
    </Context.Provider>
  );
}

/** Dates each habit was completed, keyed by habit id. */
export function useHabitDone() {
  const { data } = useStore();
  return useMemo(() => {
    const map = new Map<number, Set<string>>(data.habits.map((h) => [h.id, new Set<string>()]));
    data.habit_logs.forEach((l) => map.get(l.habit_id)?.add(l.date));
    return map;
  }, [data.habits, data.habit_logs]);
}
