import { useQueryClient } from '@tanstack/react-query';
import { post, setCsrfToken } from '../api/client';
import { ME_KEY } from '../app/queryClient';
import { useAction } from '../app/useAction';
import { Problem } from '../components/fields';
import { Gate } from '../components/Gate';
import { PasswordFields } from '../components/PasswordFields';
import { Button } from '../components/ui';
import { usePasswordForm } from '../components/usePasswordForm';

export function FirstPassword() {
  const client = useQueryClient();
  const form = usePasswordForm();
  const signOut = useAction(() => post('/admin/auth/logout'), {
    after: () => {
      setCsrfToken(null);
      client.setQueryData(ME_KEY, null);
    },
  });
  return (
    <Gate
      title="Set your own password"
      foot="Someone else chose your first password. Replace it to continue."
      onSubmit={form.submit}
    >
      <PasswordFields form={form} />
      <Problem text={form.problem} />
      <Button type="submit" size="xl" disabled={form.busy}>
        Save password
      </Button>
      <Button variant="link" onClick={() => signOut.mutate()}>
        Sign out
      </Button>
    </Gate>
  );
}
