import { useState } from 'react';
import { Download, LogOut } from 'lucide-react';
import { api, useStore } from '../lib/store.tsx';
import { todayKey } from '../lib/dates.ts';
import { Card, Field, PageHead } from '../components/ui.tsx';

export default function Settings() {
  const { data, updateUser, reload, toast } = useStore();
  const [profile, setProfile] = useState({ name: data.user.name, currency: data.user.currency, water_goal: data.user.water_goal });
  const [pw, setPw] = useState({ current: '', next: '' });
  const [remove, setRemove] = useState('');
  const attempt = async (work: () => Promise<unknown>, ok?: string) => {
    try { await work(); if (ok) toast(ok); } catch (e) { toast((e as Error).message); }
  };
  const download = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    link.download = `lifeos-export-${todayKey()}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <>
      <PageHead title="Settings" sub={data.user.email} />
      <div className="cards">
        <Card title="Profile">
          <form className="form" onSubmit={async (e) => { e.preventDefault(); if (await updateUser(profile)) toast('Saved'); }}>
            <Field label="Name"><input required maxLength={60} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></Field>
            <Field label="Currency code"><input required pattern="[A-Z]{3}" maxLength={3} value={profile.currency} onChange={(e) => setProfile({ ...profile, currency: e.target.value.toUpperCase() })} /></Field>
            <Field label="Daily water goal (glasses)"><input type="number" required min={1} max={30} value={profile.water_goal} onChange={(e) => setProfile({ ...profile, water_goal: Number(e.target.value) })} /></Field>
            <button className="btn primary">Save profile</button>
          </form>
        </Card>
        <Card title="Password">
          <form className="form" onSubmit={(e) => {
            e.preventDefault();
            void attempt(async () => { await api('POST', '/settings/password', pw); setPw({ current: '', next: '' }); }, 'Password changed');
          }}>
            <Field label="Current password"><input type="password" required autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
            <Field label="New password"><input type="password" required minLength={8} autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
            <button className="btn">Change password</button>
          </form>
        </Card>
        <Card title="Your data">
          <div className="form">
            <button className="btn" onClick={download}><Download size={15} />Export everything</button>
            <button className="btn" onClick={() => void attempt(async () => { await api('POST', '/auth/logout'); await reload(); })}><LogOut size={15} />Sign out</button>
          </div>
        </Card>
        <Card title="Delete account">
          <form className="form" onSubmit={(e) => {
            e.preventDefault();
            void attempt(async () => { await api('POST', '/settings/delete-account', { password: remove }); await reload(); });
          }}>
            <p className="soft">This permanently removes your account and everything in it.</p>
            <Field label="Type your password to confirm"><input type="password" required value={remove} onChange={(e) => setRemove(e.target.value)} /></Field>
            <button className="btn danger">Delete my account</button>
          </form>
        </Card>
      </div>
    </>
  );
}
