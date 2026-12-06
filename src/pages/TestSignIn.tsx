import { post } from '../api/client';
import { errorText } from '../api/errorText';
import type { LoginResult } from '../api/types';
import { useAction } from '../app/useAction';
import { Problem } from '../components/fields';
import { Button } from '../components/ui';

export const TEST_ADMIN_ENABLED = import.meta.env.VITE_TEST_ADMIN === 'true';

export function TestSignIn({ onSignedIn }: { onSignedIn: (result: LoginResult) => void }) {
  const signIn = useAction(() => post<LoginResult>('/admin/auth/test'), {
    inline: true,
    after: onSignedIn,
  });

  return (
    <div className="flex flex-col gap-2 border-t-3 border-dashed border-perforation pt-4">
      <Problem text={signIn.error ? errorText(signIn.error) : ''} />
      <Button
        variant="secondary"
        size="xl"
        disabled={signIn.isPending}
        onClick={() => signIn.mutate()}
      >
        Test sign-in
      </Button>
      <p className="text-center text-small text-muted">
        For testing only. No password or code needed.
      </p>
    </div>
  );
}
