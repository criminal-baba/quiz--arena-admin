import { useMutation, useQueryClient } from '@tanstack/react-query';
import { errorText } from '../api/errorText';
import { useSay } from './toast';

type Options<V, R> = {
  done?: string | ((result: R, input: V) => string);
  after?: (result: R, input: V) => void;
  inline?: boolean;
};

export function useAction<V = void, R = unknown>(
  run: (input: V) => Promise<R>,
  { done, after, inline }: Options<V, R> = {},
) {
  const say = useSay();
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (result, input) => {
      if (done) {
        say(typeof done === 'function' ? done(result, input) : done);
      }
      after?.(result, input);
    },
    onError: (error) => {
      if (!inline) {
        say(errorText(error), 'problem');
      }
    },
    onSettled: () => client.invalidateQueries({ predicate: (item) => item.queryKey[0] !== 'me' }),
  });
}
