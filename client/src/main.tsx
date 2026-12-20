import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/nunito-sans';
import './styles.css';
import { StoreProvider } from './lib/store.tsx';
import Layout from './components/Layout.tsx';
import Auth from './pages/Auth.tsx';
import Dashboard from './pages/Dashboard.tsx';
import Tasks from './pages/Tasks.tsx';
import Calendar from './pages/Calendar.tsx';
import Habits from './pages/Habits.tsx';
import Goals from './pages/Goals.tsx';
import Journal from './pages/Journal.tsx';
import Planner from './pages/Planner.tsx';
import Money from './pages/Money.tsx';
import Health from './pages/Health.tsx';
import Settings from './pages/Settings.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <StoreProvider signedOut={<Auth />}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="calendar" element={<Calendar />} />
            <Route path="habits" element={<Habits />} />
            <Route path="goals" element={<Goals />} />
            <Route path="journal" element={<Journal />} />
            <Route path="planner" element={<Planner />} />
            <Route path="money" element={<Money />} />
            <Route path="health" element={<Health />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Dashboard />} />
          </Route>
        </Routes>
      </StoreProvider>
    </BrowserRouter>
  </StrictMode>,
);
