import { useQuery } from '@tanstack/react-query';
import { ApiError, get } from '../api/client';
import type { Admin } from '../api/types';
import { Shell } from '../components/Shell';
import { Failed, Loading } from '../components/States';
import { FirstPassword } from '../pages/FirstPassword';
import { SignIn } from '../pages/SignIn';
import { ME_KEY } from './queryClient';
import { SessionContext } from './session';

async function readMe(): Promise<Admin | null> {
  try {
    return await get<Admin>('/admin/me');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return null;
    }
    throw error;
  }
}

export function App() {
  const me = useQuery({ queryKey: ME_KEY, queryFn: readMe, staleTime: 30_000 });

  if (me.data === undefined) {
    return me.isError ? <Failed error={me.error} retry={() => me.refetch()} /> : <Loading />;
  }
  if (me.data === null) {
    return <SignIn />;
  }
  if (me.data.must_change_password) {
    return <FirstPassword />;
  }
  return (
    <SessionContext.Provider value={me.data}>
      <Shell />
    </SessionContext.Provider>
  );
}
