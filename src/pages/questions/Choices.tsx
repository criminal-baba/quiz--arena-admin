import { Check } from 'lucide-react';
import type { QuestionFields } from '../../api/types';
import { LETTERS } from './useQuestionLabels';

export function Choices({ question }: { question: QuestionFields }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {question.options_en.map((option, index) => {
        const right = index === question.correct_index;
        return (
          <li
            key={LETTERS[index]}
            className={`flex items-center gap-2 rounded-control border-2 px-2.5 py-1.5 ${
              right ? 'border-success bg-success-soft' : 'border-line'
            }`}
          >
            <span className="font-bold text-muted">{LETTERS[index]}</span>
            <span className="min-w-0 flex-1 leading-snug break-words">
              <span className="block">{option}</span>
              <span lang="bn" className="block text-small text-muted">
                {question.options_bn[index]}
              </span>
            </span>
            {right && (
              <Check
                role="img"
                aria-label="Correct answer"
                className="size-4.5 flex-none text-success"
                strokeWidth={3}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
