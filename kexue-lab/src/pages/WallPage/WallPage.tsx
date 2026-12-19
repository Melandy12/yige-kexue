import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ThumbsUp, User } from 'lucide-react';
import { WORKS } from '@/data/wall';
import { store } from '@/lib/store';
import { cn } from '@/lib/utils';

interface IMine {
  items: string[];
  energy: number;
  protein: number;
  vegCount: number;
}

export default function WallPage() {
  const [liked, setLiked] = useState<Record<string, boolean>>(() =>
    store.get<Record<string, boolean>>('wall:liked', {}),
  );
  const [mine] = useState<IMine | null>(() => store.get<IMine | null>('plateSummary', null));

  const toggleLike = (id: string) => {
    const next = { ...liked, [id]: !liked[id] };
    setLiked(next);
    store.set('wall:liked', next);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-semibold tracking-tight">作品墙</h1>
          <p className="mt-2 max-w-[52ch] text-[15.5px] leading-6 text-muted-foreground">
            每个人配出来的早餐都不一样。点一下给同学的方案撑个腰，觉得有用就照着他的搭配试一试。
          </p>
        </div>
        <Link
          to="/lesson"
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-[15px] font-medium transition-colors hover:bg-accent"
        >
          去配我的一顿
          <ArrowRight className="size-3.5" />
        </Link>
      </div>

      {mine && (
        <section className="mt-7 rounded-2xl border border-primary/30 bg-primary/8 p-5">
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground">
              <User className="size-4" />
            </span>
            <div>
              <p className="text-[15.5px] font-medium">我的配餐</p>
              <p className="text-[13px] text-muted-foreground">刚刚记下来的那一顿</p>
            </div>
          </div>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {mine.items.map((item) => (
              <li key={item} className="rounded-full bg-card px-2.5 py-1 text-[13.5px] text-foreground">
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[14px] text-muted-foreground">
            能量约 {mine.energy} 千卡，蛋白质 {mine.protein} 克，蔬果 {mine.vegCount} 份
          </p>
        </section>
      )}

      <ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {WORKS.map((work) => {
          const isLiked = Boolean(liked[work.id]);
          return (
            <li key={work.id} className="flex flex-col rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-full bg-secondary text-[13.5px] font-medium text-secondary-foreground">
                  {work.author.slice(-1)}
                </span>
                <div>
                  <p className="text-[15px] font-medium">{work.author}</p>
                  <p className="text-[13px] text-muted-foreground">{work.className}</p>
                </div>
              </div>

              <p className="mt-3 flex-1 text-[15px] leading-6 text-foreground/80">{work.summary}</p>

              <ul className="mt-3 flex flex-wrap gap-1.5">
                {work.items.map((item) => (
                  <li key={item} className="rounded-full bg-muted px-2.5 py-1 text-[13px] text-muted-foreground">
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3">
                <button
                  type="button"
                  onClick={() => toggleLike(work.id)}
                  aria-pressed={isLiked}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[14px] transition-colors',
                    isLiked
                      ? 'bg-primary/12 text-primary'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                  )}
                >
                  <ThumbsUp className={cn('size-3.5', isLiked && 'fill-current')} />
                  {work.likes + (isLiked ? 1 : 0)}
                </button>
                <Link
                  to="/lesson"
                  className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  照这个配一份
                  <ArrowRight className="size-3" />
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
