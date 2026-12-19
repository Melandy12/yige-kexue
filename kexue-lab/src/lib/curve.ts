import type { ICurvePoint } from '@/data/lesson';

export const CHART_W = 640;
export const CHART_H = 300;
const PAD_LEFT = 54;
const PAD_RIGHT = 28;
const PAD_TOP = 26;
const PAD_BOTTOM = 42;
const MAX_LEVEL = 5;

export function toXY(point: ICurvePoint) {
  const x = PAD_LEFT + (point.t / 4) * (CHART_W - PAD_LEFT - PAD_RIGHT);
  const y = CHART_H - PAD_BOTTOM - (point.level / MAX_LEVEL) * (CHART_H - PAD_TOP - PAD_BOTTOM);
  return { x, y };
}

/** Catmull-Rom 转三次贝塞尔，让折线变成平滑曲线 */
export function smoothPath(points: ICurvePoint[]): string {
  const pts = points.map(toXY);
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export const AXIS = { left: PAD_LEFT, right: CHART_W - PAD_RIGHT, top: PAD_TOP, bottom: CHART_H - PAD_BOTTOM };
