import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { BookOpen, CalendarDays, CheckCircle2, HeartPulse, House, MoreHorizontal, NotebookPen, Repeat, Settings, Target, Wallet } from 'lucide-react';

const links = [
  { to: '/', label: 'Home', icon: House },
  { to: '/tasks', label: 'Tasks', icon: CheckCircle2 },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/habits', label: 'Habits', icon: Repeat },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/planner', label: 'Planner', icon: NotebookPen },
  { to: '/journal', label: 'Journal', icon: BookOpen },
  { to: '/money', label: 'Money', icon: Wallet },
  { to: '/health', label: 'Health', icon: HeartPulse },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Layout() {
  const [more, setMore] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { setMore(false); window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className="shell">
      <nav className={`nav ${more ? 'open' : ''}`} aria-label="Main">
        <div className="brand"><img src="/favicon.svg" alt="" width={30} height={30} /><span>LifeOS</span></div>
        {links.map(({ to, label, icon: Icon }, i) => (
          <NavLink key={to} to={to} end={to === '/'} className={i > 3 ? 'extra' : ''}>
            <Icon size={19} /><span>{label}</span>
          </NavLink>
        ))}
        <button className="more" onClick={() => setMore(!more)} aria-expanded={more}><MoreHorizontal size={19} /><span>More</span></button>
      </nav>
      <main key={pathname}><Outlet /></main>
    </div>
  );
}
