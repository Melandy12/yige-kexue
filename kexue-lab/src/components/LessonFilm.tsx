import { Play } from 'lucide-react';
import { BASE } from '@/lib/base';

interface ILessonFilmProps {
  src: string;
  poster?: string;
  title: string;
  note?: string;
}

/** 课时页里的动画讲解块：一段带配音的短片，比读课本更容易看懂“光怎么走” */
export default function LessonFilm({ src, poster, title, note }: ILessonFilmProps) {
  return (
    <section className="mt-8 overflow-hidden rounded-3xl border border-border bg-card/70">
      <div className="flex items-center gap-2.5 border-b border-border/60 px-5 py-3">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/12 text-primary">
          <Play className="size-3.5" />
        </span>
        <h2 className="text-[17px]">{title}</h2>
        {note ? (
          <span className="ml-auto shrink-0 text-[12.5px] text-muted-foreground">{note}</span>
        ) : null}
      </div>
      <video
        className="block w-full bg-[#1E3A2B]"
        controls
        playsInline
        preload="metadata"
        src={BASE + src}
        poster={poster ? BASE + poster : undefined}
      >
        你的浏览器不支持播放视频。
      </video>
    </section>
  );
}
