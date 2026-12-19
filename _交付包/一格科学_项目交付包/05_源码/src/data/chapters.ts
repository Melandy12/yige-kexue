// EXPORTS: IChapter{id,title,unit,grade,summary,status,minutes,path}, CHAPTERS

export interface IChapter {
  id: string;
  title: string;
  unit: string;
  grade: string;
  summary: string;
  status: 'open' | 'next';
  minutes: number;
  path: string;
}

export const CHAPTERS: IChapter[] = [
  {
    id: 'food',
    title: '食物与营养',
    unit: '第一单元',
    grade: '六年级上册',
    summary: '只喝一碗白粥，为什么第二节课就饿了？先看能量的起伏，再自己配一顿不饿到中午的早餐。',
    status: 'open',
    minutes: 20,
    path: '/lesson',
  },
  {
    id: 'light',
    title: '光',
    unit: '第二单元',
    grade: '五年级上册',
    summary: '白光打进三棱镜，出来是一道彩虹。拖一拖顶角、换一换玻璃，看七种颜色怎么被拆开。',
    status: 'open',
    minutes: 15,
    path: '/light',
  },
  {
    id: 'sound',
    title: '声音',
    unit: '第一单元',
    grade: '四年级上册',
    summary: '敲一下音叉，声音从哪来？把振动调快调慢，看空气被推得一阵紧一阵松。',
    status: 'open',
    minutes: 18,
    path: '/sound',
  },
  {
    id: 'air',
    title: '空气占据空间吗',
    unit: '第一单元',
    grade: '四年级上册',
    summary: '把杯子倒扣进水里，杯底的纸会湿吗？先猜，再做。',
    status: 'next',
    minutes: 15,
    path: '/air',
  },
];
