// EXPORTS: IFood{id,name,emojiFreeLabel,energy,protein,veg,category}, FOODS, ICurvePoint{t,level}, CURVES, IQuiz{id,q,options,answer,explain}, QUIZZES, TARGET{energyMin,energyMax,proteinMin,vegMin}, CURVE_FACTS

/** 一份食物的估算值：energy 千卡、protein 克，veg 表示算不算蔬果 */
export interface IFood {
  id: string;
  name: string;
  category: '谷薯类' | '蛋奶豆' | '蔬果';
  energy: number;
  protein: number;
  veg: boolean;
}

export const FOODS: IFood[] = [
  { id: 'porridge', name: '白粥一碗', category: '谷薯类', energy: 130, protein: 3, veg: false },
  { id: 'bun', name: '馒头一个', category: '谷薯类', energy: 220, protein: 6, veg: false },
  { id: 'egg', name: '煮鸡蛋一个', category: '蛋奶豆', energy: 70, protein: 6, veg: false },
  { id: 'milk', name: '牛奶一杯', category: '蛋奶豆', energy: 130, protein: 7, veg: false },
  { id: 'soy', name: '豆浆一杯', category: '蛋奶豆', energy: 80, protein: 6, veg: false },
  { id: 'greens', name: '拌小青菜', category: '蔬果', energy: 30, protein: 2, veg: true },
  { id: 'apple', name: '苹果半个', category: '蔬果', energy: 50, protein: 0, veg: true },
  { id: 'youtiao', name: '油条一根', category: '谷薯类', energy: 230, protein: 3, veg: false },
];

/** 一餐的参考目标：按一天 2000 千卡、早餐占 25%—30% 估 */
export const TARGET = {
  energyMin: 480,
  energyMax: 620,
  proteinMin: 18,
  vegMin: 2,
};

export interface ICurvePoint {
  t: number;
  level: number;
}

/** 两条曲线：横轴是上午 0—4 小时，纵轴是身体里能量的相对水平（示意） */
export const CURVES: Record<'porridge' | 'mixed', ICurvePoint[]> = {
  porridge: [
    { t: 0, level: 1 },
    { t: 0.5, level: 3.6 },
    { t: 1, level: 4.3 },
    { t: 1.5, level: 2.9 },
    { t: 2, level: 1.5 },
    { t: 3, level: 0.9 },
    { t: 4, level: 0.8 },
  ],
  mixed: [
    { t: 0, level: 1 },
    { t: 0.5, level: 2.2 },
    { t: 1, level: 2.9 },
    { t: 1.5, level: 3.1 },
    { t: 2, level: 3 },
    { t: 3, level: 2.5 },
    { t: 4, level: 2 },
  ],
};

export const CURVE_FACTS = [
  '白粥煮得越久，淀粉糊化越彻底，消化吸收就越快。',
  '淀粉很快变成葡萄糖，能量升得急，落得也急。',
  '鸡蛋、牛奶里的蛋白质消化慢，能量放得平缓，撑得更久。',
];

export interface IQuiz {
  id: string;
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

export const QUIZZES: IQuiz[] = [
  {
    id: 'q1',
    q: '只喝白粥的早餐，为什么第二节课就饿了？',
    options: [
      '白粥里没什么营养，等于没吃',
      '白粥主要是淀粉，消化吸收快，能量升得快也降得快',
      '白粥太稀，胃里装不下多少',
      '因为上午活动多，吃什么都一样',
    ],
    answer: 1,
    explain:
      '白粥不是没营养，而是它的淀粉糊化得彻底、吸收太快。能量半小时就冲到高点，一小时后又快速落下，饿的感觉就跟着来了。',
  },
  {
    id: 'q2',
    q: '想让上午的能量更平稳，早餐最该加什么？',
    options: ['再喝一碗白粥', '一个鸡蛋或一杯牛奶', '一根油条', '什么都不加，忍一忍'],
    answer: 1,
    explain:
      '粥加粥还是同一种快消化的淀粉，曲线照样冲高又落下。鸡蛋、牛奶里的蛋白质消化慢，能把能量拖成一条缓坡。油条能量高，但主要是油和淀粉，结构并没有变好。',
  },
  {
    id: 'q3',
    q: '一顿合格的早餐，最好包含几类食物？',
    options: ['一类就够', '两类', '至少三类', '越多越好，吃到撑'],
    answer: 2,
    explain:
      '学龄儿童膳食指南给的口径是“四选三”：谷薯类、蛋奶豆、蔬果、坚果油脂，一顿里凑够三类就算合格。类多不等于量大，吃撑反而不好。',
  },
];
