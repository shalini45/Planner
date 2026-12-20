import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Check, X, Plus, Trash2 } from 'lucide-react';
import type { Line } from '../lib/types.ts';

export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <header className="page-head">
      <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
      <div className="row wrap">{children}</div>
    </header>
  );
}

export function Card({ title, action, children, className = '' }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && <div className="card-head"><h2>{title}</h2>{action}</div>}
      {children}
    </section>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => <p className="empty">{children}</p>;

export function Tick({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" className={`tick ${on ? 'on' : ''}`} onClick={onClick} aria-pressed={on} aria-label={label}>
      <Check size={14} strokeWidth={3} />
    </button>
  );
}

export const Progress = ({ value }: { value: number }) => (
  <div className="bar" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
    <span style={{ width: `${Math.min(100, value)}%` }} />
  </div>
);

export function Ring({ value, size = 92 }: { value: number; size?: number }) {
  const r = 40;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`${value}% done`}>
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--line)" strokeWidth="9" />
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--accent)" strokeWidth="9" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} transform="rotate(-90 50 50)" className="ring-arc" />
      <text x="50" y="57" textAnchor="middle" className="ring-text">{value}%</text>
    </svg>
  );
}

export function Tabs<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="tabs" role="tablist">
      {options.map(([v, label]) => (
        <button key={v} role="tab" aria-selected={v === value} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>{label}</button>
      ))}
    </div>
  );
}

/** Native dialog: gives focus trapping and Escape to close for free. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className="modal" onClose={onClose} onMouseDown={(e) => e.target === ref.current && onClose()}>
      <div className="modal-body">
        <div className="card-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** Form with save, cancel and an optional two-step delete. */
export function Form({ onSubmit, onClose, onDelete, submitLabel = 'Save', children }: {
  onSubmit: () => Promise<boolean>; onClose: () => void; onDelete?: () => Promise<boolean>; submitLabel?: string; children: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const finish = async (work: () => Promise<boolean>) => {
    setBusy(true);
    const ok = await work();
    setBusy(false);
    if (ok) onClose();
  };
  return (
    <form className="form" onSubmit={(e: FormEvent) => { e.preventDefault(); void finish(onSubmit); }}>
      {children}
      <div className="form-actions">
        {onDelete && (
          <button type="button" className="btn danger" disabled={busy}
            onClick={() => (confirming ? void finish(onDelete) : setConfirming(true))}>
            <Trash2 size={15} />{confirming ? 'Confirm delete' : 'Delete'}
          </button>
        )}
        <span className="grow" />
        <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={busy}>{submitLabel}</button>
      </div>
    </form>
  );
}

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="field"><span>{label}</span>{children}</label>
);

/** A short checklist (priorities, goals) that saves whenever it changes. */
export function Checklist({ items, onChange, placeholder }: { items: Line[]; onChange: (next: Line[]) => void; placeholder: string }) {
  const [text, setText] = useState('');
  return (
    <div>
      {items.map((item, i) => (
        <div className="item" key={i}>
          <Tick on={item.done} label={`Toggle ${item.text}`} onClick={() => onChange(items.map((x, j) => (j === i ? { ...x, done: !x.done } : x)))} />
          <span className={`grow ${item.done ? 'struck' : ''}`}>{item.text}</span>
          <button className="icon-btn" aria-label={`Remove ${item.text}`} onClick={() => onChange(items.filter((_, j) => j !== i))}><X size={15} /></button>
        </div>
      ))}
      <form className="quick" onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) { onChange([...items, { text: text.trim(), done: false }]); setText(''); }
      }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={placeholder} maxLength={300} />
        <button className="icon-btn" aria-label="Add"><Plus size={18} /></button>
      </form>
    </div>
  );
}
