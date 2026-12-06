import { MIN_PASSWORD } from '../lib/roles';
import { Field, Input } from './fields';
import type { PasswordForm } from './usePasswordForm';

export function PasswordFields({ form }: { form: PasswordForm }) {
  return (
    <>
      <Field label="Current password">
        <Input
          type="password"
          autoComplete="current-password"
          value={form.current}
          onChange={(event) => form.setCurrent(event.target.value)}
        />
      </Field>
      <Field label="New password" hint={`At least ${MIN_PASSWORD} characters.`}>
        <Input
          type="password"
          autoComplete="new-password"
          value={form.next}
          onChange={(event) => form.setNext(event.target.value)}
        />
      </Field>
      <Field label="New password again">
        <Input
          type="password"
          autoComplete="new-password"
          value={form.again}
          onChange={(event) => form.setAgain(event.target.value)}
        />
      </Field>
    </>
  );
}
