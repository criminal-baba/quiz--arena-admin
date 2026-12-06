import { Plus } from 'lucide-react';
import { useState } from 'react';
import { patch, post, put, remove } from '../api/client';
import { errorText } from '../api/errorText';
import type { Admin, Permission, Staff } from '../api/types';
import { useStaff } from '../app/data';
import { useMe } from '../app/session';
import { useAction } from '../app/useAction';
import { Dialog } from '../components/Dialog';
import { Field, Input, Select } from '../components/fields';
import { Loaded } from '../components/States';
import { Avatar, Button, Chip, PageHeader, Switch, Table } from '../components/ui';
import { initials } from '../lib/format';
import { can, isSuper, MIN_PASSWORD, PERMISSION_NAMES, ROLE_NAMES } from '../lib/roles';

const COLUMNS = 'grid-cols-[minmax(13rem,1fr)_7.5rem_7rem_8rem_12rem]';
const RIGHTS: Permission[] = ['adjust_coins', 'delete_accounts'];

type Ask = { kind: 'reset' | 'stop'; person: Staff };

function canManage(me: Admin, person: Staff) {
  if (person.id === me.id || person.role === 'super_admin') {
    return false;
  }
  return isSuper(me) || person.role === 'moderator';
}

function state(person: Staff) {
  if (!person.is_active) {
    return 'Deactivated';
  }
  if (person.must_change_password) {
    return 'Must change password';
  }
  return person.two_factor_set_up ? 'Two-step code on' : 'Two-step code not set up';
}

function Right({ person, right }: { person: Staff; right: Permission }) {
  const me = useMe();
  const held = person.permissions.includes(right);
  const flip = useAction(
    () => {
      const path = `/admin/staff/${person.id}/permissions/${right}`;
      return held ? remove(path) : put(path);
    },
    { done: held ? `Right removed from ${person.username}` : `Right given to ${person.username}` },
  );
  return (
    <span role="cell">
      <Switch
        label={`${PERMISSION_NAMES[right]} for ${person.username}`}
        checked={held}
        disabled={flip.isPending || !person.is_active || !canManage(me, person) || !can(me, right)}
        onChange={() => flip.mutate()}
      />
    </span>
  );
}

function Row({ person, onAsk }: { person: Staff; onAsk: (ask: Ask) => void }) {
  const me = useMe();
  const managed = canManage(me, person);
  const name = person.display_name || person.username;
  const activate = useAction(() => patch(`/admin/staff/${person.id}`, { is_active: true }), {
    done: `${person.username} is active again`,
  });
  return (
    <div
      role="row"
      className={`grid items-center gap-3 border-t border-line px-5 py-2.5 ${COLUMNS}`}
    >
      <span role="cell" className="flex min-w-0 items-center gap-3">
        <Avatar text={initials(name)} />
        <span className="min-w-0 leading-tight">
          <span className="block truncate font-bold">
            {name}
            {person.id === me.id ? ' (you)' : ''}
          </span>
          <span className="block text-small text-muted">
            {person.username}, {state(person).toLowerCase()}
          </span>
        </span>
      </span>
      <span role="cell">
        <Chip tone={person.role === 'super_admin' ? 'strong' : 'quiet'}>
          {ROLE_NAMES[person.role]}
        </Chip>
      </span>
      {RIGHTS.map((right) => (
        <Right key={right} person={person} right={right} />
      ))}
      <span role="cell" className="flex justify-end">
        {managed && (
          <>
            <Button variant="link" onClick={() => onAsk({ kind: 'reset', person })}>
              Reset
            </Button>
            {person.is_active ? (
              <Button variant="linkDanger" onClick={() => onAsk({ kind: 'stop', person })}>
                Deactivate
              </Button>
            ) : (
              <Button
                variant="link"
                disabled={activate.isPending}
                onClick={() => activate.mutate()}
              >
                Activate
              </Button>
            )}
          </>
        )}
      </span>
    </div>
  );
}

function AddDialog({ onClose }: { onClose: () => void }) {
  const me = useMe();
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('moderator');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState('');
  const add = useAction(
    () =>
      post('/admin/staff', {
        username: username.trim().toLowerCase(),
        display_name: name.trim(),
        password,
        role,
      }),
    { inline: true, done: 'Staff account added', after: onClose },
  );

  const submit = () => {
    if (!/^[a-z0-9_.-]{3,32}$/.test(username.trim().toLowerCase())) {
      setProblem('Username: 3 to 32 letters, digits, dot, dash or underscore.');
    } else if (password.length < MIN_PASSWORD) {
      setProblem(`Use at least ${MIN_PASSWORD} characters for the password.`);
    } else {
      setProblem('');
      add.mutate();
    }
  };

  return (
    <Dialog
      title="Add staff"
      text="They sign in with this password once, set up the two-step code and choose their own."
      action="Add account"
      busy={add.isPending}
      problem={problem || (add.error ? errorText(add.error) : '')}
      onSubmit={submit}
      onClose={onClose}
    >
      <Field label="Username">
        <Input
          autoComplete="off"
          autoCapitalize="none"
          maxLength={32}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
      </Field>
      <Field label="Name">
        <Input maxLength={50} value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field label="Role">
        <Select value={role} onChange={(event) => setRole(event.target.value)}>
          <option value="moderator">Moderator</option>
          {isSuper(me) && <option value="admin">Admin</option>}
        </Select>
      </Field>
      <Field label="First password" hint={`At least ${MIN_PASSWORD} characters.`}>
        <Input
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Field>
    </Dialog>
  );
}

function ResetDialog({ person, onClose }: { person: Staff; onClose: () => void }) {
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState('');
  const reset = useAction(() => post(`/admin/staff/${person.id}/reset`, { password }), {
    inline: true,
    done: `Password reset for ${person.username}`,
    after: onClose,
  });
  return (
    <Dialog
      title={`Reset ${person.username}?`}
      text="Their password and two-step code are replaced, and they are signed out."
      action="Reset account"
      danger
      busy={reset.isPending}
      problem={problem || (reset.error ? errorText(reset.error) : '')}
      onSubmit={() => {
        if (password.length < MIN_PASSWORD) {
          setProblem(`Use at least ${MIN_PASSWORD} characters for the password.`);
        } else {
          setProblem('');
          reset.mutate();
        }
      }}
      onClose={onClose}
    >
      <Field label="New first password" hint={`At least ${MIN_PASSWORD} characters.`}>
        <Input
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Field>
    </Dialog>
  );
}

function StopDialog({ person, onClose }: { person: Staff; onClose: () => void }) {
  const stop = useAction(() => patch(`/admin/staff/${person.id}`, { is_active: false }), {
    inline: true,
    done: `${person.username} is deactivated`,
    after: onClose,
  });
  return (
    <Dialog
      title={`Deactivate ${person.username}?`}
      text="They are signed out, cannot sign in and lose their rights. Rights they gave to others are removed too."
      action="Deactivate"
      danger
      busy={stop.isPending}
      problem={stop.error ? errorText(stop.error) : ''}
      onSubmit={() => stop.mutate()}
      onClose={onClose}
    />
  );
}

export function StaffPage() {
  const staff = useStaff(true);
  const [adding, setAdding] = useState(false);
  const [ask, setAsk] = useState<Ask | null>(null);
  return (
    <>
      <PageHeader title="Staff">
        <Button onClick={() => setAdding(true)}>
          <Plus aria-hidden className="size-5" strokeWidth={2.5} />
          Add staff
        </Button>
      </PageHeader>
      <p className="text-muted">Both rights are off until someone gives them.</p>
      <Loaded query={staff}>
        {(people) => (
          <Table
            label="Staff"
            columns={COLUMNS}
            heads={['Person', 'Role', 'Adjust coins', 'Delete accounts', 'Account']}
            minWidth="min-w-215"
            endLast
          >
            {people.map((person) => (
              <Row key={person.id} person={person} onAsk={setAsk} />
            ))}
          </Table>
        )}
      </Loaded>
      <p className="text-small text-muted">
        The super admin always has both rights. Deleting player accounts is not built yet.
      </p>
      {adding && <AddDialog onClose={() => setAdding(false)} />}
      {ask?.kind === 'reset' && <ResetDialog person={ask.person} onClose={() => setAsk(null)} />}
      {ask?.kind === 'stop' && <StopDialog person={ask.person} onClose={() => setAsk(null)} />}
    </>
  );
}
