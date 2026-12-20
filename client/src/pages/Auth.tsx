import { useState } from 'react';
import { api, useStore } from '../lib/store.tsx';
import { Field } from '../components/ui.tsx';
import Scene from '../components/Scene.tsx';

export default function Auth() {
  const { reload, toast } = useStore();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [v, setV] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const register = mode === 'register';
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });

  return (
    <div className="auth">
      <div className="auth-art">
        <Scene part="morning" />
        <div><h1>LifeOS</h1><p>My personal life planner. One quiet place for your days.</p></div>
      </div>
      <form className="card form" onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await api('POST', `/auth/${mode}`, v);
          await reload();
        } catch (err) {
          toast((err as Error).message);
        }
        setBusy(false);
      }}>
        <h2>{register ? 'Create your space' : 'Welcome back'}</h2>
        {register && <Field label="Your name"><input required autoComplete="name" value={v.name} onChange={set('name')} /></Field>}
        <Field label="Email"><input type="email" required autoComplete="email" value={v.email} onChange={set('email')} /></Field>
        <Field label="Password">
          <input type="password" required minLength={register ? 8 : undefined} autoComplete={register ? 'new-password' : 'current-password'} value={v.password} onChange={set('password')} />
        </Field>
        <button className="btn primary" disabled={busy}>{register ? 'Create account' : 'Sign in'}</button>
        <button type="button" className="link" onClick={() => setMode(register ? 'login' : 'register')}>
          {register ? 'I already have an account' : 'New here? Create an account'}
        </button>
      </form>
    </div>
  );
}
