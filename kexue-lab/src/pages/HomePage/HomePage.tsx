import { Link } from 'react-router-dom';
import { ArrowRight, Clock3 } from 'lucide-react';
import { CHAPTERS } from '@/data/chapters';
import { BASE } from '@/lib/base';

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-5">
      <section className="grid gap-10 pb-16 pt-12 md:grid-cols-[1.05fr_0.95fr] md:items-center">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-[13.5px] font-medium text-accent-foreground">
            <span className="size-1.5 rounded-full bg-primary" />
            六年级上册 · 第一单元 · 食物与营养
          </p>

          <h1 className="mt-5 text-[39px] font-normal leading-[1.3] tracking-normal md:text-[48px]">
            只喝一碗白粥，
            <br />
            第二节课为什么会饿？
          </h1>

          <p className="mt-4 max-w-[46ch] text-[17px] leading-7 text-muted-foreground">
            这一课不急着告诉你“要均衡饮食”。先看两条能量曲线长什么样，再自己配一顿早餐，看它能不能撑到中午。
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to="/lesson"
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-[16px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              开始这一课
              <ArrowRight className="size-4" />
            </Link>
            <Link
              to="/wall"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-5 py-2.5 text-[16px] font-medium text-foreground transition-colors hover:bg-accent"
            >
              看看别人的配餐
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap gap-x-7 gap-y-2 text-[14px] text-muted-foreground">
            <span>看懂 · 4 分钟</span>
            <span>动手 · 8 分钟</span>
            <span>闯关 · 5 分钟</span>
          </div>
        </div>

        <div className="relative">
          <span className="absolute -top-3 left-10 z-10 h-6 w-24 -rotate-3 rounded-sm bg-chart-2/40" />
          <img
            src={`${BASE}images/hero.jpg`}
            alt="摊开的科学观察记录本，方格纸上画着一碗粥和一个鸡蛋，旁边放着放大镜和刚发芽的绿豆"
            className="w-full rounded-2xl border border-border bg-card object-cover shadow-sm"
          />
        </div>
      </section>

      <section className="pb-4">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-[23px] font-semibold tracking-tight">课程</h2>
          <p className="text-[14px] text-muted-foreground">按 2026 教科版教材章节编排</p>
        </div>

        <ul className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {CHAPTERS.map((chapter) =>
            chapter.status === 'open' ? (
              <li key={chapter.id}>
                <Link
                  to={chapter.path}
                  className="flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-shadow hover:shadow-md"
                >
                  <div className="flex items-center gap-1.5 text-[13.5px] text-muted-foreground">
                    <span>{chapter.unit}</span>
                    <span>·</span>
                    <span>{chapter.grade}</span>
                    <span className="ml-auto rounded-full bg-primary/10 px-2 py-0.5 text-[12.5px] font-medium text-primary">
                      已开放
                    </span>
                  </div>
                  <h3 className="mt-3 text-[19.5px] font-semibold">{chapter.title}</h3>
                  <p className="mt-2 flex-1 text-[15px] leading-6 text-muted-foreground">{chapter.summary}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-[15px] font-medium text-primary">
                    进入这一课
                    <ArrowRight className="size-4" />
                  </span>
                </Link>
              </li>
            ) : (
              <li key={chapter.id}>
                <div className="flex h-full flex-col rounded-2xl border border-dashed border-border bg-card/60 p-5">
                  <div className="flex items-center gap-1.5 text-[13.5px] text-muted-foreground">
                    <span>{chapter.unit}</span>
                    <span>·</span>
                    <span>{chapter.grade}</span>
                    <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[12.5px]">
                      <Clock3 className="size-3" />
                      下一批
                    </span>
                  </div>
                  <h3 className="mt-3 text-[19.5px] font-semibold text-foreground/70">{chapter.title}</h3>
                  <p className="mt-2 flex-1 text-[15px] leading-6 text-muted-foreground">{chapter.summary}</p>
                  <span className="mt-4 text-[14px] text-muted-foreground">还在做，排在这一轮之后</span>
                </div>
              </li>
            ),
          )}
        </ul>
      </section>
    </div>
  );
}
