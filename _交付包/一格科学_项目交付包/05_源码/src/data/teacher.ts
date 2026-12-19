// EXPORTS: IReviewItem{id,label,detail,status}, REVIEW_ITEMS, DRAFT_POINTS, DRAFT_BLOCKS

export interface IReviewItem {
  id: string;
  label: string;
  detail: string;
  status: 'pending' | 'pass' | 'back';
}

export const REVIEW_ITEMS: IReviewItem[] = [
  {
    id: 'k1',
    label: '知识点对齐',
    detail: '识别到 4 个知识点：食物的营养、淀粉糊化、蛋白质消化、早餐四类食物，均命中 2026 教科版六年级上册第一单元。',
    status: 'pending',
  },
  {
    id: 'k2',
    label: '互动组件',
    detail: '生成 2 个可操作组件：能量曲线对比、早餐餐盘搭配。参数与目标值已按一餐 480—620 千卡标定。',
    status: 'pending',
  },
  {
    id: 'k3',
    label: '题目与错因',
    detail: '生成 3 道分层题，每道错选项挂 1 条错因解释。第 2 题与第 1 题的因果链已核对，无冲突。',
    status: 'pending',
  },
];

export const DRAFT_POINTS = ['食物中的营养', '淀粉糊化与消化速度', '蛋白质让能量更平稳', '早餐四选三'];

export const DRAFT_BLOCKS = ['能量曲线对比（60 秒）', '早餐餐盘搭配（可操作）', '三道分层题（含错因）'];
