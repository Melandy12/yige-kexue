import { useState } from 'react';
import { Leaf } from 'lucide-react';
import CurveSection from './sections/CurveSection';
import PlateSection from './sections/PlateSection';
import QuizSection from './sections/QuizSection';
import { store } from '@/lib/store';
import { cn } from '@/lib/utils';

const STEPS = [
  { id: 'watch', label: '看懂', hint: '两条能量曲线' },
  { id: 'build', label: '动手', hint: '配一顿早餐' },
  { id: 'quiz', label: '闯关', hint: '三道题' },
] as const;

type StepId = (typeof STEPS)[number]['id'];

export default function LessonPage() {
  const [step, setStep] = useState<StepId>('watch');
  const [done, setDone] = useState<Record<string, boolean>>(() =>
    store.get<Record<string, boolean>>('progress', {}),
  );

  const advance = (from: StepId) => {
    const next = { ...done, [from]: true };
    setDone(next);
    store.set('progress', next);

    const index = STEPS.findIndex((item) => item.id === from);
    const nextStep = STEPS[index + 1];
    if (nextStep) setStep(nextStep.id);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 pb-6 pt-10">
      <div>
        <p className="text-[13.5px] text-muted-foreground">六年级上册 · 第一单元 · 2026 教科版</p>
        <h1 className="mt-1.5 text-[30px] font-semibold tracking-tight">食物与营养</h1>
        <p className="mt-2 max-w-[54ch] text-[15.5px] leading-6 text-muted-foreground">
          先看懂能量怎么起伏，再自己配一顿能撑到中午的早餐，最后用三道题检验一下。
        </p>
      </div>

      <div className="mt-6 flex gap-1.5 overflow-x-auto">
        {STEPS.map((item, index) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setStep(item.id)}
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[14px] transition-colors',
              step === item.id
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:bg-accent',
            )}
          >
            <span className="tabular-nums opacity-70">{index + 1}</span>
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_190px]">
        <div className="min-w-0 rounded-2xl border border-border bg-card/70 p-5 md:p-6">
          {step === 'watch' && <CurveSection onDone={() => advance('watch')} />}
          {step === 'build' && <PlateSection onDone={() => advance('build')} />}
          {step === 'quiz' && <QuizSection onDone={() => advance('quiz')} />}
        </div>

        <aside className="rounded-2xl border border-border bg-card p-4 lg:sticky lg:top-24 lg:self-start">
          <p className="text-[13px] text-muted-foreground">这一课的生长</p>
          <ol className="mt-3">
            {STEPS.map((item, index) => {
              const isDone = Boolean(done[item.id]);
              return (
                <li key={item.id} className="relative flex gap-3 pb-5 last:pb-0">
                  {index < STEPS.length - 1 && (
                    <span className="absolute left-[11px] top-7 h-[calc(100%-1.75rem)] w-px bg-border" />
                  )}
                  <span
                    className={cn(
                      'relative z-10 grid size-6 shrink-0 place-items-center rounded-full border',
                      isDone
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-card text-muted-foreground',
                    )}
                  >
                    {isDone ? <Leaf className="size-3.5" /> : <span className="text-[10.5px]">{index + 1}</span>}
                  </span>
                  <button type="button" onClick={() => setStep(item.id)} className="text-left">
                    <span
                      className={cn(
                        'block text-[15px] leading-6',
                        step === item.id ? 'font-medium text-foreground' : 'text-muted-foreground',
                      )}
                    >
                      {item.label}
                    </span>
                    <span className="block text-[13px] leading-5 text-muted-foreground">{item.hint}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </aside>
      </div>
    </div>
  );
}
