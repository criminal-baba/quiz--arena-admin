import type { ReactNode } from 'react';
import { Navigate, type RouteObject } from 'react-router';
import { Crash } from '../components/Crash';
import { ActivityLog } from '../pages/ActivityLog';
import { CoinReportPage } from '../pages/CoinReportPage';
import { Home } from '../pages/Home';
import { News } from '../pages/News';
import { Players } from '../pages/Players';
import { Questions } from '../pages/questions/Questions';
import { Rooms } from '../pages/Rooms';
import { SettingsPage } from '../pages/SettingsPage';
import { StaffPage } from '../pages/StaffPage';
import { App } from './App';
import { screensFor } from './screens';
import { useMe } from './session';

function Allowed({ path, children }: { path: string; children: ReactNode }) {
  const me = useMe();
  return screensFor(me).some((screen) => screen.path === path) ? (
    children
  ) : (
    <Navigate to="/" replace />
  );
}

const page = (path: string, element: ReactNode) => ({
  path,
  element: <Allowed path={path}>{element}</Allowed>,
});

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <App />,
    errorElement: <Crash />,
    children: [
      page('/', <Home />),
      page('/players', <Players />),
      page('/questions', <Questions />),
      page('/rooms', <Rooms />),
      page('/news', <News />),
      page('/coins', <CoinReportPage />),
      page('/staff', <StaffPage />),
      page('/activity', <ActivityLog />),
      page('/settings', <SettingsPage />),
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
];
