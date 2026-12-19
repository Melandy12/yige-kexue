import { Link } from 'react-router-dom';
import { ArrowRight, FlaskConical } from 'lucide-react';
import { findGroup } from '@/data/lessons';

export default function ChapterPage({ groupId }: { groupId: 'light' | 'sound' }) {
  const group = findGroup(groupId);

  if (!group) return null;

  return (
    <div className="mx-auto max-w-6xl px-5 pb-6 pt-10">
      <p className="text-[13.5px] text-muted-foreground">
        {group.grade} · {group.unit}《{group.title}》
      </p>
      <h1 className="mt-1.5 text-[32px] leading-tight">
        {group.id === 'light' ? '光会拐弯，但也有它的规矩' : '声音看不见，却是振动跑出来的'}
      </h1>
      <p className="mt-2 max-w-[58ch] text-[15.5px] leading-7 text-muted-foreground">
        {group.intro}
      </p>

      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {group.lessons.map((lesson) => (
          <Link
            key={lesson.id}
            to={`${group.path}/${lesson.no}`}
            className="group flex gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/45 hover:bg-accent/50"
          >
            <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-[14px] tabular-nums text-muted-foreground group-hover:bg-primary group-hover:text-primary-foreground">
              {lesson.no}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className="text-[16.5px] leading-6">{lesson.title}</span>
                {lesson.lab ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/12 px-2 py-0.5 text-[12px] text-primary">
                    <FlaskConical className="size-3" />
                    能动手
                  </span>
                ) : null}
              </span>
              <span className="mt-1 block text-[13.5px] leading-6 text-muted-foreground">
                {lesson.summary}
              </span>
            </span>
            <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
          </Link>
        ))}
      </div>

      <p className="mt-6 text-[13.5px] leading-6 text-muted-foreground">
        课时顺序按现行教科版教材编排。标着「能动手」的课有可以自己拖的参数化实验，其余课的正文里都写了对应的
        课堂验证办法 —— 一根橡皮筋、一碗水、一根手指，都能把那一课的关键点做出来。
      </p>
    </div>
  );
}
