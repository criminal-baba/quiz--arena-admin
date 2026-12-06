import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { post } from '../api/client';
import { errorText } from '../api/errorText';
import { ME_KEY } from '../app/queryClient';
import { useAction } from '../app/useAction';
import { MIN_PASSWORD } from '../lib/roles';

export function usePasswordForm(after?: () => void) {
  const client = useQueryClient();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [problem, setProblem] = useState('');

  const save = useAction(
    () => post('/admin/me/password', { current_password: current, new_password: next }),
    {
      inline: true,
      done: 'Password changed',
      after: () => {
        after?.();
        void client.invalidateQueries({ queryKey: ME_KEY });
      },
    },
  );

  const submit = () => {
    if (!current) {
      setProblem('Enter your current password.');
    } else if (next.length < MIN_PASSWORD) {
      setProblem(`Use at least ${MIN_PASSWORD} characters for the new password.`);
    } else if (next !== again) {
      setProblem('The two new passwords are not the same.');
    } else {
      setProblem('');
      save.mutate();
    }
  };

  return {
    current,
    setCurrent,
    next,
    setNext,
    again,
    setAgain,
    submit,
    busy: save.isPending,
    problem: problem || (save.error ? errorText(save.error) : ''),
  };
}

export type PasswordForm = ReturnType<typeof usePasswordForm>;
