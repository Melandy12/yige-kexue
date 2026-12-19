import { useState, type ChangeEvent } from 'react';
import { BookOpenCheck, Check, ImagePlus, Loader2, Send, Undo2, X } from 'lucide-react';
import { toast } from 'sonner';
import { DRAFT_BLOCKS, DRAFT_POINTS, REVIEW_ITEMS, type IReviewItem } from '@/data/teacher';
import { cn } from '@/lib/utils';

const GEN_STEPS = ['正在识别课本页面', '正在拆出知识点', '正在生成互动与题目'];

export default function TeacherPage() {
  const [preview, setPreview] = useState<string | null>(null);
  const [stage, setStage] = useState<'idle' | 'generating' | 'done'>('idle');
  const [stepIndex, setStepIndex] = useState(0);
  const [reviews, setReviews] = useState<IReviewItem[]>(REVIEW_ITEMS);

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPreview(String(reader.result));
    reader.readAsDataURL(file);
  };

  const run = async () => {
    if (stage === 'generating') {
      return;
    }
    setStage('generating');
    setStepIndex(0);
    for (let i = 1; i <= GEN_STEPS.length; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 650));
      setStepIndex(i);
    }
    setReviews(REVIEW_ITEMS.map((item) => ({ ...item, status: 'pending' as const })));
    setStage('done');
    toast.success('学习页草稿生成好了，逐条审一下');
  };

  const setStatus = (id: string, status: 'pass' | 'back') => {
    setReviews((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
  };

  const allPassed = reviews.every((item) => item.status === 'pass');

  const publish = () => {
    if (!allPassed) {
      toast.error('还有条目没过审，先审完再发');
      return;
    }
    toast.success('已发布到六(2)班');
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <div>
        <h1 className="text-[30px] font-semibold tracking-tight">教师端</h1>
        <p className="mt-2 max-w-[56ch] text-[15.5px] leading-6 text-muted-foreground">
          拍一页课本传上来，系统拆出知识点，生成一页可以动手的学习页。生成的东西先过你这一关，才发到班
          级。
        </p>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-[14.5px] font-semibold">1 课本页</h2>
          <label className="mt-3 block cursor-pointer">
            <input type="file" accept="image/*" className="hidden" onChange={onFile} />
            {preview ? (
              <span className="block overflow-hidden rounded-xl border border-border">
                <img src={preview} alt="刚上传的课本页面" className="w-full object-cover" />
              </span>
            ) : (
              <span className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border px-4 py-10 text-center">
                <ImagePlus className="size-6 text-muted-foreground" />
                <span className="text-[15px]">点这里选一张课本照片</span>
                <span className="text-[13px] text-muted-foreground">支持 jpg、png</span>
              </span>
            )}
          </label>

          <button
            type="button"
            onClick={run}
            disabled={stage === 'generating'}
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-[15.5px] font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {stage === 'generating' ? <Loader2 className="size-4 animate-spin" /> : <BookOpenCheck className="size-4" />}
            {stage === 'generating' ? '生成中' : '生成学习页'}
          </button>

          {stage !== 'idle' && (
            <ol className="mt-4 space-y-2">
              {GEN_STEPS.map((label, index) => {
                const finished = stepIndex > index;
                const running = stepIndex === index && stage === 'generating';
                return (
                  <li key={label} className="flex items-center gap-2 text-[14px]">
                    <span
                      className={cn(
                        'grid size-4 shrink-0 place-items-center rounded-full border',
                        finished
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border text-muted-foreground',
                      )}
                    >
                      {finished ? <Check className="size-2.5" /> : null}
                    </span>
                    <span className={finished ? 'text-foreground' : 'text-muted-foreground'}>{label}</span>
                    {running && <Loader2 className="size-3 animate-spin text-muted-foreground" />}
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[14.5px] font-semibold">2 生成结果与审核</h2>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[12.5px] text-muted-foreground">示例数据</span>
          </div>

          {stage !== 'done' ? (
            <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-10 text-center text-[14px] text-muted-foreground">
              生成之后，这里会列出拆出来的知识点、互动组件和题目，供你逐条审。
            </p>
          ) : (
            <div className="mt-4">
              <div className="rounded-xl bg-accent/60 px-3.5 py-3">
                <p className="text-[13.5px] font-medium text-accent-foreground">拆出的知识点</p>
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {DRAFT_POINTS.map((point) => (
                    <li key={point} className="rounded-full bg-card px-2.5 py-1 text-[13px] text-foreground">
                      {point}
                    </li>
                  ))}
                </ul>
                <p className="mt-2.5 text-[13.5px] font-medium text-accent-foreground">生成的互动</p>
                <ul className="mt-1 space-y-0.5">
                  {DRAFT_BLOCKS.map((block) => (
                    <li key={block} className="text-[13px] leading-5 text-foreground/75">
                      {block}
                    </li>
                  ))}
                </ul>
              </div>

              <ul className="mt-3 space-y-2">
                {reviews.map((item) => (
                  <li key={item.id} className="rounded-xl border border-border p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[15px] font-medium">{item.label}</p>
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[12.5px]',
                          item.status === 'pass' && 'bg-primary/12 text-primary',
                          item.status === 'back' && 'bg-destructive/10 text-destructive',
                          item.status === 'pending' && 'bg-muted text-muted-foreground',
                        )}
                      >
                        {item.status === 'pass' ? '已通过' : item.status === 'back' ? '已退回' : '待审'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13.5px] leading-5 text-muted-foreground">{item.detail}</p>
                    <div className="mt-2.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setStatus(item.id, 'pass')}
                        className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-[13.5px] transition-colors hover:bg-accent"
                      >
                        <Check className="size-3.5" />
                        通过
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatus(item.id, 'back')}
                        className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-[13.5px] text-muted-foreground transition-colors hover:bg-accent"
                      >
                        <Undo2 className="size-3.5" />
                        退回
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={publish}
                className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-[15.5px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                <Send className="size-4" />
                发布到六(2)班
              </button>
              {!allPassed && (
                <p className="mt-2 flex items-center gap-1 text-[13px] text-muted-foreground">
                  <X className="size-3" />
                  三条都通过才能发布
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
