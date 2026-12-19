// EXPORTS: IWork{id,author,className,summary,items,likes}, WORKS

export interface IWork {
  id: string;
  author: string;
  className: string;
  summary: string;
  items: string[];
  likes: number;
}

export const WORKS: IWork[] = [
  {
    id: 'w1',
    author: '小舟',
    className: '六(2)班',
    summary: '把白粥换成杂粮粥，加了一个鸡蛋和半个苹果，第二节课真的没那么饿了。',
    items: ['杂粮粥', '煮鸡蛋', '苹果半个'],
    likes: 26,
  },
  {
    id: 'w2',
    author: '阿禾',
    className: '六(1)班',
    summary: '我家早上只喝豆浆，试了加一个馒头，能量刚好落在 500 千卡上下。',
    items: ['豆浆', '馒头', '拌小青菜'],
    likes: 18,
  },
  {
    id: 'w3',
    author: '小满',
    className: '六(3)班',
    summary: '油条不能多吃，一根就 230 千卡了，我是拿它跟鸡蛋换着配的。',
    items: ['油条半根', '牛奶', '苹果半个'],
    likes: 11,
  },
];
