import { Button } from './ui';

export function Crash() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-120 flex-col items-start justify-center gap-4 px-4">
      <h1 className="text-title font-bold">This screen stopped working</h1>
      <p className="text-muted">Reload the page. Anything you already saved is safe.</p>
      <Button onClick={() => window.location.reload()}>Reload</Button>
    </main>
  );
}
