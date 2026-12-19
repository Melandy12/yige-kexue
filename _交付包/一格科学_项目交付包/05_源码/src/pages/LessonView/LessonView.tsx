import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronDown, Sparkles } from 'lucide-react';
import DispersionLab from '@/components/DispersionLab';
import TuningForkLab from '@/components/TuningForkLab';
import ReflectionLab from '@/components/ReflectionLab';
import TravelLab from '@/components/TravelLab';
import LessonFilm from '@/components/LessonFilm';
import { findGroup, type ILesson } from '@/data/lessons';
import { HANDS_ON, HEADLINES } from '@/data/headlines';
import { cn } from '@/lib/utils';

const LABS: Record<string, () => React.JSX.Element> = {
  prism: DispersionLab,
  fork: TuningForkLab,
  reflect: ReflectionLab,
  travel: TravelLab,
};

export default function LessonView({ groupId }: { groupId: 'light' | 'sound' }) {
  const [open, setOpen] = useState<number | null>(null);
  const params = useParams();
  const group = findGroup(groupId);
  const no = Number(params.no ?? '1');
  const lesson: ILesson | undefined = group?.lessons.find((item) => item.no === no);

  if (!group || !lesson) {
    return (
      <div className="mx-auto max-w-6xl px-5 pb-6 pt-10">
        <p className="text-[15px] text-muted-foreground">没有找到这一课。</p>
        <Link to={group?.path ?? '/'} className="mt-3 inline-block text-[15px] text-primary">
          回到《{group?.title ?? '课程'}》
        </Link>
      </div>
    );
  }

  const Lab = lesson.lab ? LABS[lesson.lab] : undefined;
  const handsOn = HANDS_ON[lesson.id];

  return (
    <div className="mx-auto max-w-6xl px-5 pb-6 pt-8">
      <Link
        to={group.path}
        className="inline-flex items-center gap-1.5 text-[13.5px] text-muted-foreground hover:text-primary"
      >
        <ArrowLeft className="size-3.5" />
        回到《{group.title}》目录
      </Link>

      <p className="mt-4 text-[13.5px] text-muted-foreground">
        {group.grade} · {group.unit}《{group.title}》· 第 {lesson.no} 课 {lesson.title}
      </p>
      <h1 className="mt-1.5 text-[32px] leading-tight">
        {HEADLINES[lesson.id] ?? lesson.title}
      </h1>
      <p className="mt-2 max-w-[56ch] text-[15.5px] leading-7 text-muted-foreground">
        {lesson.summary}
      </p>

      {lesson.film ? <LessonFilm {...lesson.film} /> : null}

      {Lab ? <Lab /> : null}

      <section className="mt-8 rounded-2xl border border-border bg-card/70 p-5 md:p-6">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" />
          <h2 className="text-[19px]">课本上讲的三件事</h2>
        </div>
        <ol className="mt-3 space-y-2 text-[15px] leading-7 text-muted-foreground">
          {lesson.points.map((point, index) => (
            <li key={point} className="flex gap-2">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary/60" />
              <span>
                <span className="text-foreground">{['一', '二', '三', '四'][index]}、</span>
                {point}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {handsOn ? (
        <section className="mt-6 rounded-2xl border border-border bg-card/70 p-5 md:p-6">
          <h2 className="text-[19px]">顺手能做的三件事</h2>
          <ol className="mt-3 space-y-2 text-[15px] leading-7 text-muted-foreground">
            {handsOn.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </section>
      ) : null}

      <section className="mt-6 rounded-2xl border border-border bg-card/70 p-5 md:p-6">
        <h2 className="text-[19px]">想一想</h2>
        <div className="mt-3 divide-y divide-border">
          {lesson.questions.map((item, index) => {
            const isOpen = open === index;
            return (
              <div key={item.q} className="py-1">
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : index)}
                  className="flex w-full items-start gap-2 py-2.5 text-left"
                >
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-secondary text-[12px] text-muted-foreground">
                    {index + 1}
                  </span>
                  <span className="flex-1 text-[15.5px] leading-7">{item.q}</span>
                  <ChevronDown
                    className={cn(
                      'mt-1 size-4 shrink-0 text-muted-foreground transition-transform',
                      isOpen && 'rotate-180',
                    )}
                  />
                </button>
                {isOpen && (
                  <p className="pb-3 pl-7 text-[14.5px] leading-7 text-muted-foreground">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {lesson.note ? (
        <p className="mt-6 text-[13.5px] leading-6 text-muted-foreground">{lesson.note}</p>
      ) : null}
    </div>
  );
}
