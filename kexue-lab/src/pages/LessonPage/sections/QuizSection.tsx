import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { QUIZZES } from '@/data/lesson';
import { store } from '@/lib/store';
import { cn } from '@/lib/utils';

export default function QuizSection({ onDone }: { onDone: () => void }) {
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const solvedCount = QUIZZES.filter((quiz) => answers[quiz.id] === quiz.answer).length;
  const allSolved = solvedCount === QUIZZES.length;

  const pick = (quizId: string, index: number) => {
    const next = { ...answers, [quizId]: index };
    setAnswers(next);
    store.set('quiz', next);
    const correct = QUIZZES.filter((quiz) => next[quiz.id] === quiz.answer).length;
    if (correct === QUIZZES.length) {
      onDone();
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <p className="text-[15px] leading-6 text-muted-foreground">三道题，选错会告诉你错在哪，可以再选一次。</p>
        <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-[13.5px] tabular-nums text-muted-foreground">
          {solvedCount} / {QUIZZES.length}
        </span>
      </div>

      <ol className="mt-5 space-y-5">
        {QUIZZES.map((quiz, quizIndex) => {
          const chosen = answers[quiz.id];
          const isCorrect = chosen === quiz.answer;
          return (
            <li key={quiz.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex gap-3">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-[13.5px] font-medium text-secondary-foreground">
                  {quizIndex + 1}
                </span>
                <h3 className="text-[14.5px] font-medium leading-6">{quiz.q}</h3>
              </div>

              <ul className="mt-3.5 grid gap-2 sm:grid-cols-2">
                {quiz.options.map((option, optionIndex) => {
                  const active = chosen === optionIndex;
                  const correctOption = optionIndex === quiz.answer;
                  return (
                    <li key={option}>
                      <button
                        type="button"
                        onClick={() => pick(quiz.id, optionIndex)}
                        className={cn(
                          'flex w-full items-start gap-2 rounded-xl border px-3.5 py-2.5 text-left text-[15px] leading-6 transition-colors',
                          isCorrect && correctOption && 'border-primary bg-primary/8',
                          !isCorrect && active && 'border-destructive bg-destructive/8',
                          !(active || (isCorrect && correctOption)) && 'border-border hover:border-primary/40 hover:bg-accent',
                        )}
                      >
                        <span className="mt-0.5 shrink-0">
                          {isCorrect && correctOption ? (
                            <Check className="size-4 text-primary" />
                          ) : !isCorrect && active ? (
                            <X className="size-4 text-destructive" />
                          ) : (
                            <span className="block size-4 rounded-full border border-current opacity-30" />
                          )}
                        </span>
                        <span>{option}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {chosen !== undefined && !isCorrect && (
                <p className="mt-3 rounded-xl bg-chart-2/18 px-3.5 py-2.5 text-[14px] leading-6 text-chart-4">
                  {quiz.explain}
                </p>
              )}

              {isCorrect && (
                <p className="mt-3 text-[14px] leading-6 text-primary">对了。{quiz.explain}</p>
              )}
            </li>
          );
        })}
      </ol>

      {allSolved && (
        <div className="mt-5 rounded-2xl border border-primary/30 bg-primary/8 px-5 py-4">
          <p className="text-[16px] font-medium text-primary">这一课走完了</p>
          <p className="mt-1 text-[14px] leading-6 text-foreground/75">
            你已经能解释“为什么饿”，也能配出一顿撑得住的早餐。去作品墙看看别人怎么配的。
          </p>
        </div>
      )}
    </div>
  );
}
