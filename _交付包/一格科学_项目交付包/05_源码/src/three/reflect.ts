/** 平面镜反射：按反射定律算光线，不画预算好的动画 */

export const MIRROR_MIN = -34;
export const MIRROR_MAX = 34;
export const BEAM_MIN = -72;
export const BEAM_MAX = 72;

export interface Vec2 {
  x: number;
  y: number;
}

export interface ReflectionTrace {
  /** 镜面法线（单位向量） */
  normal: Vec2;
  /** 入射光线前进方向（单位向量，指向入射点） */
  incoming: Vec2;
  /** 反射光线方向（单位向量，离开入射点） */
  outgoing: Vec2;
  /** 入射角，度 */
  incidence: number;
  /** 反射角，度，永远等于入射角 */
  reflection: number;
  /** 偏转角 = 入射角 + 反射角 */
  deflection: number;
  /** 光是不是照到了镜子背面 */
  grazing: boolean;
}

const toRad = (deg: number) => (deg * Math.PI) / 180;

/**
 * @param mirrorAngle 镜面绕垂直纸面的轴转的角度（度），正数让镜面左端翘起
 * @param beamAngle 入射光线相对“正上方”偏转的角度（度），正数向右斜
 */
export function traceReflection(mirrorAngle: number, beamAngle: number): ReflectionTrace {
  const mirror = toRad(mirrorAngle);
  const normal: Vec2 = { x: -Math.sin(mirror), y: Math.cos(mirror) };

  const beam = toRad(beamAngle);
  const incoming: Vec2 = { x: Math.sin(beam), y: -Math.cos(beam) };

  const dot = incoming.x * normal.x + incoming.y * normal.y;
  const outgoing: Vec2 = {
    x: incoming.x - 2 * dot * normal.x,
    y: incoming.y - 2 * dot * normal.y,
  };

  const cosine = Math.min(1, Math.max(0, Math.abs(dot)));
  const incidence = (Math.acos(cosine) * 180) / Math.PI;

  return {
    normal,
    incoming,
    outgoing,
    incidence,
    reflection: incidence,
    deflection: incidence * 2,
    grazing: incidence > 84,
  };
}

/** 粗糙面：把同一束光打散成一簇方向，用来对比镜面反射与漫反射 */
export function scatterReflection(mirrorAngle: number, beamAngle: number, count = 9) {
  const base = traceReflection(mirrorAngle, beamAngle);
  const spread = 46;
  const rays: Vec2[] = [];
  for (let index = 0; index < count; index += 1) {
    const offset = -spread / 2 + (spread / (count - 1)) * index;
    const angle = Math.atan2(base.outgoing.y, base.outgoing.x) + toRad(offset);
    rays.push({ x: Math.cos(angle), y: Math.sin(angle) });
  }
  return rays;
}
