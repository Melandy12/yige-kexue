// EXPORTS: Vec2, raySegment, refract, prismGeometry, SPECTRUM, GLASSES, GlassKey, refractiveIndex, traceSpectrum, SpectrumPath

export interface Vec2 {
  x: number;
  y: number;
}

const sub = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, y: a.y - b.y });
const add = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, y: a.y + b.y });
const mul = (a: Vec2, k: number): Vec2 => ({ x: a.x * k, y: a.y * k });
const dot = (a: Vec2, b: Vec2): number => a.x * b.x + a.y * b.y;
const cross = (a: Vec2, b: Vec2): number => a.x * b.y - a.y * b.x;

export const normalize = (a: Vec2): Vec2 => {
  const len = Math.hypot(a.x, a.y) || 1;
  return { x: a.x / len, y: a.y / len };
};

/** 射线 o + s*d 与线段 p→q 求交，返回射线参数 s（单位：d 的长度倍数） */
export function raySegment(
  o: Vec2,
  d: Vec2,
  p: Vec2,
  q: Vec2,
): { s: number; t: number } | null {
  const seg = sub(q, p);
  const denom = cross(d, seg);
  if (Math.abs(denom) < 1e-9) return null;
  const po = sub(p, o);
  const s = cross(po, seg) / denom;
  const t = cross(po, d) / denom;
  if (s < 1e-6 || t < -1e-6 || t > 1 + 1e-6) return null;
  return { s, t };
}

/**
 * 斯涅尔折射（向量形式）。
 * i、n 均为单位向量，n 必须指向入射介质一侧（即 dot(i, n) < 0）。
 * eta = n1 / n2。返回 null 表示发生全反射。
 */
export function refract(i: Vec2, n: Vec2, eta: number): Vec2 | null {
  const cosi = -dot(n, i);
  const sin2t = eta * eta * (1 - cosi * cosi);
  if (sin2t > 1) return null;
  const k = eta * cosi - Math.sqrt(1 - sin2t);
  return normalize(add(mul(i, eta), mul(n, k)));
}

export interface PrismGeometry {
  top: Vec2;
  left: Vec2;
  right: Vec2;
  height: number;
  halfBase: number;
}

/**
 * 等腰三棱镜：高度固定为 2，底边宽度由顶角决定。
 * 这样拖顶角时画面尺度稳定，变的是真正的几何角度。
 */
export function prismGeometry(apexDeg: number): PrismGeometry {
  const height = 2;
  const halfBase = height * Math.tan(((apexDeg * Math.PI) / 180) / 2);
  return {
    top: { x: 0, y: height },
    left: { x: -halfBase, y: 0 },
    right: { x: halfBase, y: 0 },
    height,
    halfBase,
  };
}

export interface SpectrumBand {
  name: string;
  nm: number;
  hex: string;
}

/** 可见光七色，波长单位 nm */
export const SPECTRUM: SpectrumBand[] = [
  { name: '红', nm: 700, hex: '#E4572E' },
  { name: '橙', nm: 620, hex: '#F08B32' },
  { name: '黄', nm: 580, hex: '#EFC63C' },
  { name: '绿', nm: 530, hex: '#5AA463' },
  { name: '青', nm: 495, hex: '#3FA0A8' },
  { name: '蓝', nm: 460, hex: '#3E6DAD' },
  { name: '紫', nm: 415, hex: '#7B5AA6' },
];

export type GlassKey = 'crown' | 'flint';

/** 柯西色散公式 n = A + B/λ²，λ 取 μm */
export const GLASSES: Record<GlassKey, { name: string; A: number; B: number }> = {
  crown: { name: '普通玻璃', A: 1.5046, B: 0.0042 },
  flint: { name: '火石玻璃', A: 1.6217, B: 0.0139 },
};

export function refractiveIndex(nm: number, glass: GlassKey): number {
  const lambda = nm / 1000;
  const { A, B } = GLASSES[glass];
  return A + B / (lambda * lambda);
}

export interface SpectrumPath {
  band: SpectrumBand;
  /** 从光源到屏幕的折线，屏幕内的点算最后一段 */
  points: Vec2[];
  /** 出射方向相对入射方向的偏折角（度） */
  deviation: number;
  /** 打到屏幕上的纵坐标 */
  screenY: number;
}

export interface TraceResult {
  paths: SpectrumPath[];
  /** 入射点 */
  entry: Vec2;
  /** 入射角（度） */
  incidenceDeg: number;
  geometry: PrismGeometry;
  /** 光线与屏幕的交点纵坐标范围，用于摆放光斑 */
  screenX: number;
  /** 内部光路终点（第一个棱镜出射点），用来画"分光开始"的位置 */
  exit: Vec2;
}

const deg = (rad: number) => (rad * 180) / Math.PI;

/**
 * 追迹一束白光穿过三棱镜后，七个波长各自落在屏幕上的位置。
 * hitRatio：入射点在左面上的相对高度，0 在顶点、1 在底边。
 *
 * 入射角不让人手调，而是自动取最小偏折位置（两侧对称，r1 = r2 = A/2）：
 * 这是真实实验里转动棱镜要找的那个位置，也是七种色光都能透出来的角度。
 * 若固定水平入射，60° 棱镜里紫光会超过临界角被全反射，彩虹就断了。
 *
 * amplify：出射方向的偏折角放大倍数。真实红紫只差 1—2 度，屏上挤成一条线，
 * 放大是为了看得见，screenY 因此是"放大示意位置"，deviation 永远是真实值。
 */
export function traceSpectrum(
  apexDeg: number,
  hitRatio: number,
  glass: GlassKey,
  amplify = 6,
  screenX = 26,
): TraceResult {
  const geometry = prismGeometry(apexDeg);
  const ratio = Math.min(0.94, Math.max(0.06, hitRatio));
  const halfApex = ((apexDeg * Math.PI) / 180) / 2;

  const nYellow = refractiveIndex(580, glass);
  const sinI = Math.min(0.985, nYellow * Math.sin(halfApex));
  const incidence = Math.asin(sinI);
  const dirAngle = incidence - halfApex;
  const dir: Vec2 = { x: Math.cos(dirAngle), y: Math.sin(dirAngle) };

  const entry: Vec2 = {
    x: geometry.top.x + ratio * (geometry.left.x - geometry.top.x),
    y: geometry.top.y + ratio * (geometry.left.y - geometry.top.y),
  };
  const origin: Vec2 = { x: entry.x - dir.x * 3.2, y: entry.y - dir.y * 3.2 };

  const leftNormal = normalize({ x: -geometry.height, y: geometry.halfBase });
  const rightNormal = normalize({ x: geometry.height, y: geometry.halfBase });
  const incidenceDeg = deg(incidence);

  interface RawRay {
    band: SpectrumBand;
    exitPoint: Vec2;
    out: Vec2;
    realDeviation: number;
  }

  const raw: RawRay[] = [];
  let exit: Vec2 = entry;

  for (const band of SPECTRUM) {
    const n = refractiveIndex(band.nm, glass);
    const inside = refract(dir, leftNormal, 1 / n);
    if (!inside) continue;

    const toRight = raySegment(entry, inside, geometry.top, geometry.right);
    const toBottom = raySegment(entry, inside, geometry.left, geometry.right);
    let next: { s: number; t: number } | null = toRight;
    let faceNormal = rightNormal;
    if (!next || (toBottom && toBottom.s < next.s)) {
      next = toBottom;
      faceNormal = { x: 0, y: -1 };
    }
    if (!next) continue;

    const exitPoint: Vec2 = {
      x: entry.x + inside.x * next.s,
      y: entry.y + inside.y * next.s,
    };

    const out = refract(inside, mul(faceNormal, -1), n);
    if (!out || out.x <= 0.05) continue;

    if (raw.length === 0) exit = exitPoint;
    raw.push({
      band,
      exitPoint,
      out,
      realDeviation: deg(Math.abs(Math.atan2(out.y, out.x))),
    });
  }

  /**
   * 放大只放大"彼此之间的差别"，不放大整体偏折角：
   * 七色出射方向各减去它们的平均方向、乘放大倍数再放回去，
   * 否则倍数一大，光就整体飞出画面了。红光仍在上、紫光仍在下。
   */
  const meanAngle =
    raw.length > 0
      ? raw.reduce((sum, item) => sum + Math.atan2(item.out.y, item.out.x), 0) / raw.length
      : 0;

  const paths: SpectrumPath[] = [];
  for (const item of raw) {
    const ownAngle = Math.atan2(item.out.y, item.out.x);
    const shownAngle = meanAngle + (ownAngle - meanAngle) * amplify;
    const shown = { x: Math.cos(shownAngle), y: Math.sin(shownAngle) };

    const sScreen = (screenX - item.exitPoint.x) / shown.x;
    if (sScreen <= 0) continue;
    const screenY = item.exitPoint.y + shown.y * sScreen;

    paths.push({
      band: item.band,
      points: [origin, entry, item.exitPoint, { x: screenX, y: screenY }],
      deviation: item.realDeviation,
      screenY,
    });
  }

  return { paths, entry, incidenceDeg, geometry, screenX, exit };
}
