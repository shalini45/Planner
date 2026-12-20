import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useStore } from '../lib/store.tsx';
import { addMonths, format, friendly, todayKey } from '../lib/dates.ts';
import { Card, Empty, Field, Form, Modal, PageHead, Progress } from '../components/ui.tsx';
import type { Transaction } from '../lib/types.ts';

const categories = ['Food', 'Home', 'Transport', 'Health', 'Shopping', 'Bills', 'Fun', 'Learning', 'Savings', 'Salary', 'Other'];

function TransactionModal({ item, onClose }: { item: Partial<Transaction>; onClose: () => void }) {
  const { create, update, remove } = useStore();
  const [v, setV] = useState({
    type: item.type ?? 'expense', amount: item.amount?.toString() ?? '', category: item.category ?? 'Food',
    date: item.date ?? todayKey(), note: item.note ?? '',
  });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  const value = () => ({ ...v, type: v.type as Transaction['type'], amount: Number(v.amount) });
  return (
    <Modal title={item.id ? 'Edit entry' : 'New entry'} onClose={onClose}>
      <Form onClose={onClose}
        onSubmit={() => (item.id ? update('transactions', item.id, value()) : create('transactions', value()))}
        onDelete={item.id ? () => remove('transactions', item.id!) : undefined}>
        <div className="grid2">
          <Field label="Type"><select value={v.type} onChange={set('type')}><option value="expense">Expense</option><option value="income">Income</option></select></Field>
          <Field label="Amount"><input autoFocus type="number" required min="0.01" step="0.01" value={v.amount} onChange={set('amount')} /></Field>
          <Field label="Category">
            <input list="money-categories" required value={v.category} onChange={set('category')} maxLength={60} />
            <datalist id="money-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
          </Field>
          <Field label="Date"><input type="date" required value={v.date} onChange={set('date')} /></Field>
        </div>
        <Field label="Note"><input value={v.note} onChange={set('note')} /></Field>
      </Form>
    </Modal>
  );
}

export default function Money() {
  const { data, updateUser } = useStore();
  const [month, setMonth] = useState(todayKey().slice(0, 7));
  const [editing, setEditing] = useState<Partial<Transaction> | null>(null);
  const { currency, monthly_budget: budget } = data.user;
  const money = (n: number) => new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(n);
  const list = data.transactions.filter((t) => t.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const sum = (type: string) => list.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0);
  const spent = sum('expense');
  const byCategory = Object.entries(list.filter((t) => t.type === 'expense')
    .reduce<Record<string, number>>((m, t) => ({ ...m, [t.category]: (m[t.category] ?? 0) + t.amount }), {}))
    .sort((a, b) => b[1] - a[1]);

  return (
    <>
      <PageHead title="Money" sub={format(month, { month: 'long', year: 'numeric' })}>
        <button className="icon-btn" onClick={() => setMonth(addMonths(month, -1))} aria-label="Previous month"><ChevronLeft size={18} /></button>
        <button className="icon-btn" onClick={() => setMonth(addMonths(month, 1))} aria-label="Next month"><ChevronRight size={18} /></button>
        <button className="btn primary" onClick={() => setEditing({})}><Plus size={16} />Add entry</button>
      </PageHead>
      <Card className="stats">
        {([['Income', sum('income')], ['Spent', spent], ['Balance', sum('income') - spent]] as const)
          .map(([label, value]) => <div className="stat" key={label}><strong>{money(value)}</strong><span>{label}</span></div>)}
      </Card>
      <div className="columns">
        <div className="stack">
          <Card title="Monthly budget">
            <label className="field"><span>Budget ({currency})</span>
              <input type="number" min="0" step="1" defaultValue={budget || ''} placeholder="Set a limit"
                onBlur={(e) => Number(e.target.value) !== budget && void updateUser({ monthly_budget: Number(e.target.value) })} />
            </label>
            {budget > 0 && (
              <>
                <Progress value={Math.round((spent / budget) * 100)} />
                <p className={spent > budget ? 'late' : 'soft'}>{spent > budget ? `${money(spent - budget)} over budget` : `${money(budget - spent)} left to spend`}</p>
              </>
            )}
          </Card>
          <Card title="Where it went">
            {byCategory.map(([name, value]) => (
              <div className="goal-line" key={name}>
                <div className="row between"><span>{name}</span><em>{money(value)}</em></div>
                <Progress value={Math.round((value / spent) * 100)} />
              </div>
            ))}
            {!byCategory.length && <Empty>No spending recorded this month.</Empty>}
          </Card>
        </div>
        <Card title="Entries">
          {list.map((t) => (
            <button className="item item-main horizontal" key={t.id} onClick={() => setEditing(t)}>
              <span>{t.category}<span className="meta"><em>{friendly(t.date)}</em>{t.note && <em>{t.note}</em>}</span></span>
              <strong className={t.type === 'income' ? 'gain' : ''}>{t.type === 'income' ? '+' : '−'}{money(t.amount)}</strong>
            </button>
          ))}
          {!list.length && <Empty>Nothing yet this month.</Empty>}
        </Card>
      </div>
      {editing && <TransactionModal item={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
