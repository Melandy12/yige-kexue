/** 室温空气里的声速，米每秒 */
export const SOUND_SPEED = 343;

/** 这只音叉能调到的频率范围，覆盖小学课堂上听得出高低的一段 */
export const FREQ_MIN = 196;
export const FREQ_MAX = 784;

/** 画面把真实振动放慢的倍数：一秒几百次的抖动，不放慢只能看到一团糊 */
export const SLOW_FACTOR = 260;

const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

/** 频率换算成琴键上的音名，孩子对「A4」比对「440 赫兹」更有感觉 */
export function noteName(freq: number) {
  const midi = Math.round(69 + 12 * Math.log2(freq / 440));
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return `${name}${octave}`;
}

/** 空气中的波长，厘米 */
export function wavelengthCm(freq: number) {
  return (SOUND_SPEED / freq) * 100;
}

/**
 * 画面里的示意波长：真实波长在 44 厘米到 1.75 米之间，
 * 一个屏幕塞不下几个完整波形，所以按频率等比压缩，只保留「越高越密」这个关系。
 */
export function visualWavelength(freq: number) {
  return 4.6 * (440 / freq);
}

/** 每秒钟振动多少次，等价于频率 */
export function vibrationsPerSecond(freq: number) {
  return Math.round(freq);
}
