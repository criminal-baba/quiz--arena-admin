import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError, post, setCsrfToken } from '../api/client';
import { errorText } from '../api/errorText';
import type { LoginResult, TotpSetup } from '../api/types';
import { ME_KEY } from '../app/queryClient';
import { useAction } from '../app/useAction';
import { Field, Input, Problem } from '../components/fields';
import { Gate } from '../components/Gate';
import { Button } from '../components/ui';
import { TEST_ADMIN_ENABLED, TestSignIn } from './TestSignIn';

type Step = 'password' | 'code' | 'setup';

const FEET: Record<Step, string> = {
  password: 'Sign-in has two steps: your password, then the code from your authenticator app.',
  code: 'The code changes every 30 seconds.',
  setup: 'You only do this once. Keep the key private.',
};

const CODE = 'min-h-14 text-center text-title font-bold tracking-[0.3em]';

function signInText(error: unknown) {
  if (error instanceof ApiError && error.code === 'invalid_credentials') {
    return 'The username, password or code is not correct.';
  }
  return errorText(error);
}

export function SignIn() {
  const client = useQueryClient();
  const [step, setStep] = useState<Step>('password');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [setupToken, setSetupToken] = useState('');
  const [setup, setSetup] = useState<TotpSetup | null>(null);
  const [problem, setProblem] = useState('');

  const finish = (result: LoginResult) => {
    setCsrfToken(result.csrf_token);
    client.removeQueries({ predicate: (item) => item.queryKey[0] !== 'me' });
    client.setQueryData(ME_KEY, result.admin);
  };

  const signIn = useAction(
    async (totp: string) => {
      const result = await post<LoginResult>('/admin/auth/login', {
        username,
        password,
        totp_code: totp || null,
      });
      if (result.status === 'authenticated') {
        return { result, details: null };
      }
      const details = await post<TotpSetup>('/admin/auth/totp/setup', {
        setup_token: result.setup_token,
      });
      return { result, details };
    },
    {
      inline: true,
      after: ({ result, details }) => {
        if (details) {
          setSetupToken(result.setup_token ?? '');
          setSetup(details);
          setCode('');
          setStep('setup');
        } else {
          finish(result);
        }
      },
    },
  );

  const verify = useAction(
    () => post<LoginResult>('/admin/auth/totp/verify', { setup_token: setupToken, code }),
    { inline: true, after: finish },
  );

  const restart = () => {
    setStep('password');
    setCode('');
    setProblem('');
    setSetup(null);
    signIn.reset();
    verify.reset();
  };

  const submit = () => {
    setProblem('');
    if (step === 'password') {
      if (!username.trim() || !password) {
        setProblem('Enter your username and password.');
      } else {
        setStep('code');
      }
    } else if (!/^\d{6}$/.test(code)) {
      setProblem('Enter the 6 digits.');
    } else if (step === 'code') {
      signIn.mutate(code);
    } else {
      verify.mutate();
    }
  };

  const failure = signIn.error ?? verify.error;
  const shown = problem || (failure ? signInText(failure) : '');
  const busy = signIn.isPending || verify.isPending;

  const codeField = (
    <Field label="6-digit code">
      <Input
        key={step}
        autoFocus
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        placeholder="000000"
        className={CODE}
        value={code}
        onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
      />
    </Field>
  );

  return (
    <Gate title="Quiz Arena staff" foot={FEET[step]} onSubmit={submit}>
      {step === 'password' && (
        <div key="password" className="enter flex flex-col gap-4">
          <Field label="Username">
            <Input
              autoComplete="username"
              autoCapitalize="none"
              className="min-h-12"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </Field>
          <Field label="Password">
            <Input
              type="password"
              autoComplete="current-password"
              className="min-h-12"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
          <Problem text={shown} />
          <Button type="submit" size="xl">
            Continue
          </Button>
          {TEST_ADMIN_ENABLED && <TestSignIn onSignedIn={finish} />}
        </div>
      )}
      {step === 'code' && (
        <div key="code" className="enter flex flex-col gap-4">
          {codeField}
          <Problem text={shown} />
          <Button type="submit" size="xl" disabled={busy}>
            Sign in
          </Button>
          <Button
            variant="link"
            disabled={busy}
            onClick={() => {
              setProblem('');
              signIn.mutate('');
            }}
          >
            First time? Set up two-step sign-in
          </Button>
          <Button variant="link" onClick={restart}>
            Back
          </Button>
        </div>
      )}
      {step === 'setup' && setup && (
        <div key="setup" className="enter flex flex-col gap-4">
          <p>Add this key to an authenticator app on your phone, then enter the code it shows.</p>
          <div className="rounded-control border-3 border-dashed border-perforation bg-tint p-3 text-center">
            <div className="text-small text-muted">Setup key</div>
            <code className="font-mono text-strong font-bold break-all">
              {setup.secret.replace(/(.{4})/g, '$1 ').trim()}
            </code>
          </div>
          <a
            href={setup.provisioning_uri}
            className="text-center font-bold text-primary underline underline-offset-4"
          >
            Open in an authenticator app on this device
          </a>
          {codeField}
          <Problem text={shown} />
          <Button type="submit" size="xl" disabled={busy}>
            Finish sign-in
          </Button>
          <Button variant="link" onClick={restart}>
            Start again
          </Button>
        </div>
      )}
    </Gate>
  );
}
