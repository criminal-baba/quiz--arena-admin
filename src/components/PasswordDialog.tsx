import { Dialog } from './Dialog';
import { PasswordFields } from './PasswordFields';
import { usePasswordForm } from './usePasswordForm';

export function PasswordDialog({ onClose }: { onClose: () => void }) {
  const form = usePasswordForm(onClose);
  return (
    <Dialog
      title="Change your password"
      action="Save password"
      busy={form.busy}
      problem={form.problem}
      onSubmit={form.submit}
      onClose={onClose}
    >
      <PasswordFields form={form} />
    </Dialog>
  );
}
