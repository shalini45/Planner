// All dates are local calendar strings (YYYY-MM-DD), which avoids timezone drift.
const pad = (n: number) => String(n).padStart(2, '0');

export const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d || 1);
};
export const todayKey = () => toKey(new Date());
export const addDays = (k: string, n: number) => {
  const d = fromKey(k);
  d.setDate(d.getDate() + n);
  return toKey(d);
};
export const addMonths = (month: string, n: number) => {
  const d = fromKey(month);
  d.setMonth(d.getMonth() + n);
  return toKey(d).slice(0, 7);
};
export const weekday = (k: string) => fromKey(k).getDay();
export const weekStart = (k: string) => addDays(k, -((weekday(k) + 6) % 7)); // Monday
export const weekDays = (k: string) => Array.from({ length: 7 }, (_, i) => addDays(weekStart(k), i));
export const monthGrid = (month: string) => {
  const first = weekStart(`${month}-01`);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(first, i));
  return cells[35].startsWith(month) ? cells : cells.slice(0, 35);
};
export const format = (k: string, options: Intl.DateTimeFormatOptions) =>
  fromKey(k).toLocaleDateString(undefined, options);
export const short = (k: string) => format(k, { day: 'numeric', month: 'short' });
export const friendly = (k: string) => {
  const t = todayKey();
  if (k === t) return 'Today';
  if (k === addDays(t, 1)) return 'Tomorrow';
  if (k === addDays(t, -1)) return 'Yesterday';
  return format(k, { weekday: 'short', day: 'numeric', month: 'short' });
};
export const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
export const fromMinutes = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
