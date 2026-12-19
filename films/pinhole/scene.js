// 小孔成像：自由画面幕。u 是这一幕里的秒数，画面只由 u 决定（references/shots.md、kits/README.md）
//
// 几何（1920x1080，示意不按真实比例，见 facts.md）
//   烛火在左，火苗尖 A、烛底 B 两点发光 → 直线穿过中间挡板上的小孔 → 落到右边的屏上
//   上端的光落到屏的下方，下端的光落到屏的上方，两束光在小孔处交叉，像就倒了

const GEO = {
  objX: 400,
  flameTop: 392,
  flameMid: 452,
  candleTop: 492,
  candleBot: 674,
  holeX: 1060,
  holeY: 545,
  scrX: 1600,
  scrTop: 330,
  scrBot: 782,
};

const WARM = '#F2B33D';
const WARM_DEEP = '#E08A2B';
const SCREEN = '#E7EEDA';
const BOARD = '#2F4A3A';

// 屏上的两个落点：A、孔、落点三点共线
const HIT_TOP_RAY = GEO.holeY + ((GEO.holeY - GEO.flameTop) / (GEO.holeX - GEO.objX)) * (GEO.scrX - GEO.holeX);
const HIT_BOT_RAY = GEO.holeY + ((GEO.holeY - GEO.candleBot) / (GEO.holeX - GEO.objX)) * (GEO.scrX - GEO.holeX);

function filmColors() {
  let c = {};
  try {
    c = KIT && KIT.shots && KIT.shots.col ? KIT.shots.col(FILM.theme) : {};
  } catch (e) {
    c = {};
  }
  return {
    ink: (c && c.ink) || '#1E3A2B',
    dim: (c && c.dim) || '#6E8474',
    accent: (c && (c.gold || c.accent)) || '#4C8C3F',
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// 蜡烛：火苗 + 烛身 + 烛座。pulse 让火苗轻轻跳
function drawCandle(ctx, alpha, pulse) {
  const C = filmColors();
  ctx.save();
  ctx.globalAlpha = alpha;

  // 烛座：压在下端那束光下面，别让光线从座子里穿出来
  ctx.fillStyle = C.dim;
  roundRect(ctx, GEO.objX - 52, GEO.candleBot + 6, 104, 20, 8);
  ctx.fill();

  // 烛身
  const bodyTop = GEO.candleTop;
  const bodyH = GEO.candleBot - bodyTop;
  const grad = ctx.createLinearGradient(GEO.objX - 30, 0, GEO.objX + 30, 0);
  grad.addColorStop(0, '#EFE6CE');
  grad.addColorStop(0.55, '#FBF5E4');
  grad.addColorStop(1, '#E3D8BC');
  ctx.fillStyle = grad;
  roundRect(ctx, GEO.objX - 30, bodyTop, 60, bodyH, 10);
  ctx.fill();

  // 烛芯
  ctx.strokeStyle = '#6B5B46';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(GEO.objX, bodyTop + 2);
  ctx.lineTo(GEO.objX, bodyTop - 12);
  ctx.stroke();

  // 火苗外焰
  const flameCx = GEO.objX;
  const flameCy = (GEO.flameTop + GEO.candleTop - 12) / 2 + 6;
  const flameRy = (GEO.candleTop - 12 - GEO.flameTop) / 2 + pulse * 4;
  const flameRx = 26 + pulse * 2;
  const fg = ctx.createRadialGradient(flameCx, flameCy + 8, 2, flameCx, flameCy, flameRy);
  fg.addColorStop(0, '#FFF3C4');
  fg.addColorStop(0.45, WARM);
  fg.addColorStop(1, 'rgba(224,138,43,0.15)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.ellipse(flameCx, flameCy, flameRx, flameRy, 0, 0, Math.PI * 2);
  ctx.fill();

  // 内焰
  ctx.fillStyle = WARM_DEEP;
  ctx.beginPath();
  ctx.ellipse(flameCx, flameCy + 8, 12, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // 火苗外的柔光
  const glow = ctx.createRadialGradient(flameCx, flameCy, 6, flameCx, flameCy, 120);
  glow.addColorStop(0, 'rgba(242,179,61,0.28)');
  glow.addColorStop(1, 'rgba(242,179,61,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(flameCx, flameCy, 120, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// 挡板（中间留一个小孔）与屏
function drawRig(ctx, alpha) {
  const C = filmColors();
  ctx.save();
  ctx.globalAlpha = alpha;

  // 屏：一块白屏，不是一根线
  ctx.save();
  ctx.shadowColor = 'rgba(60,80,60,0.18)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetX = 6;
  ctx.fillStyle = SCREEN;
  roundRect(ctx, GEO.scrX - 20, GEO.scrTop, 40, GEO.scrBot - GEO.scrTop, 10);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(76,140,63,0.42)';
  ctx.lineWidth = 3;
  roundRect(ctx, GEO.scrX - 20, GEO.scrTop, 40, GEO.scrBot - GEO.scrTop, 10);
  ctx.stroke();

  // 挡板：孔上下两段
  const gap = 34;
  const segs = [
    [GEO.scrTop - 16, GEO.holeY - gap],
    [GEO.holeY + gap, GEO.scrBot + 16],
  ];
  ctx.fillStyle = BOARD;
  segs.forEach(([y0, y1]) => {
    roundRect(ctx, GEO.holeX - 13, y0, 26, y1 - y0, 6);
    ctx.fill();
  });

  // 孔的位置标一个亮点
  ctx.fillStyle = '#FFF8DC';
  ctx.beginPath();
  ctx.arc(GEO.holeX, GEO.holeY, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// 一条光线：从 from 经 hole 到 to，prog 控制画到哪儿
function drawRay(ctx, from, hole, to, prog, alpha, width) {
  if (prog <= 0) return;
  const seg1 = Math.hypot(hole.x - from.x, hole.y - from.y);
  const seg2 = Math.hypot(to.x - hole.x, to.y - hole.y);
  const total = seg1 + seg2;
  const len = total * Math.min(1, prog);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineWidth = width || 7;
  ctx.strokeStyle = WARM;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);

  if (len <= seg1) {
    const k = seg1 === 0 ? 0 : len / seg1;
    ctx.lineTo(from.x + (hole.x - from.x) * k, from.y + (hole.y - from.y) * k);
  } else {
    ctx.lineTo(hole.x, hole.y);
    const k = seg2 === 0 ? 0 : (len - seg1) / seg2;
    ctx.lineTo(hole.x + (to.x - hole.x) * k, hole.y + (to.y - hole.y) * k);
  }
  ctx.stroke();

  // 线上的一层柔光，让光看起来是发出来的
  ctx.globalAlpha = alpha * 0.25;
  ctx.lineWidth = (width || 7) * 3.2;
  ctx.stroke();
  ctx.restore();
}

function lightSpot(ctx, x, y, r, alpha) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, '#FFF3C4');
  g.addColorStop(0.5, WARM);
  g.addColorStop(1, 'rgba(242,179,61,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function label(ctx, text, x, y, alpha, size, color) {
  if (alpha <= 0) return;
  const C = filmColors();
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `500 ${size || 34}px "Microsoft YaHei", "SimSun", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // 描一圈对比色再填：深字描浅边、浅字描深边，压在光线或深底上都读得清
  const fill = color || C.dim;
  let lightText = false;
  if (fill.charAt(0) === '#') {
    const r = parseInt(fill.slice(1, 3), 16);
    const g = parseInt(fill.slice(3, 5), 16);
    const b = parseInt(fill.slice(5, 7), 16);
    lightText = 0.299 * r + 0.587 * g + 0.114 * b > 165;
  }
  ctx.lineWidth = 6;
  ctx.strokeStyle = lightText ? 'rgba(30,58,43,0.82)' : 'rgba(250,247,238,0.92)';
  ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}

// 每幕三句，按幕长把三句等分开，画面动作跟着句走
function lineTime(shot, i) {
  const total = (shot && shot.len) || 10;
  const lead = 0.6;
  const usable = Math.max(1, total - 1.3);
  return lead + (usable * i) / 3;
}

FILM.scene('path', (u, shot) => {
  const { ctx } = FILM;
  const pulse = Math.sin(u * 3.1) * 0.5 + 0.5;

  const t0 = lineTime(shot, 0);
  const t1 = lineTime(shot, 1);
  const t2 = lineTime(shot, 2);

  const intro = FILM.ramp(u, 0.1, 1.1);
  const stand = FILM.ramp(u, t1, t1 + 1.4);
  const toHole = FILM.ramp(u, t2, t2 + 1.8);

  drawRig(ctx, intro);
  drawCandle(ctx, intro, pulse);

  // 两个发光点：火苗尖 A、烛底 B
  const spotIn = FILM.ramp(u, t0 + 0.4, t0 + 1.2);
  lightSpot(ctx, GEO.objX, GEO.flameTop, 16, spotIn);
  lightSpot(ctx, GEO.objX, GEO.candleBot, 14, spotIn);
  label(ctx, '上端', GEO.objX - 92, GEO.flameTop - 4, spotIn * 0.95, 30);
  label(ctx, '下端', GEO.objX - 92, GEO.candleBot + 4, spotIn * 0.95, 30);

  // 第 2 句：两束光先在空气里直着走
  const stopX = GEO.holeX - (GEO.holeX - GEO.objX) * 0.14;
  const aStand = { x: stopX, y: GEO.flameTop + (GEO.holeY - GEO.flameTop) * 0.86 };
  const bStand = { x: stopX, y: GEO.candleBot + (GEO.holeY - GEO.candleBot) * 0.86 };
  drawRay(ctx, { x: GEO.objX, y: GEO.flameTop }, aStand, aStand, stand, 0.85, 7);
  drawRay(ctx, { x: GEO.objX, y: GEO.candleBot }, bStand, bStand, stand, 0.85, 7);

  // 第 3 句：上端那束光一路走到小孔
  drawRay(
    ctx,
    { x: GEO.objX, y: GEO.flameTop },
    { x: GEO.holeX, y: GEO.holeY },
    { x: GEO.holeX, y: GEO.holeY },
    toHole,
    0.95,
    8
  );

  label(ctx, '烛火', GEO.objX, GEO.candleBot + 62, intro * 0.9, 32);
  label(ctx, '小孔', GEO.holeX, GEO.scrTop - 52, intro * 0.9, 32);
  label(ctx, '屏', GEO.scrX, GEO.scrTop - 52, intro * 0.9, 32);
});

FILM.scene('cross', (u, shot) => {
  const { ctx } = FILM;
  const pulse = Math.sin(u * 3.1) * 0.5 + 0.5;

  const t0 = lineTime(shot, 0);
  const t1 = lineTime(shot, 1);
  const t2 = lineTime(shot, 2);

  const toScreenA = FILM.ramp(u, t0, t0 + 1.5);
  const toScreenB = FILM.ramp(u, t1, t1 + 1.5);
  const showImage = FILM.ramp(u, t2, t2 + 1.2);
  const zoomK = FILM.ramp(u, t2 + 0.2, t2 + 2.4);

  // 第 3 句开始慢慢推近小孔一带，把交叉那一下放大
  ctx.save();
  const cx = 1120;
  const cy = 552;
  const z = 1 + 0.16 * zoomK;
  ctx.translate(cx, cy);
  ctx.scale(z, z);
  ctx.translate(-cx, -cy);

  drawRig(ctx, 1);
  drawCandle(ctx, 1, pulse);

  // 已经到孔的那一束
  drawRay(
    ctx,
    { x: GEO.objX, y: GEO.flameTop },
    { x: GEO.holeX, y: GEO.holeY },
    { x: GEO.holeX, y: GEO.holeY },
    1,
    0.95,
    8
  );
  drawRay(
    ctx,
    { x: GEO.objX, y: GEO.candleBot },
    { x: GEO.holeX, y: GEO.holeY },
    { x: GEO.holeX, y: GEO.holeY },
    1,
    0.95,
    8
  );

  // 第 4 句：上端的光穿过孔，落到屏的下方
  drawRay(
    ctx,
    { x: GEO.holeX, y: GEO.holeY },
    { x: GEO.holeX, y: GEO.holeY },
    { x: GEO.scrX, y: HIT_TOP_RAY },
    toScreenA,
    0.95,
    8
  );
  // 第 5 句：下端的光穿过孔，落到屏的上方
  drawRay(
    ctx,
    { x: GEO.holeX, y: GEO.holeY },
    { x: GEO.holeX, y: GEO.holeY },
    { x: GEO.scrX, y: HIT_BOT_RAY },
    toScreenB,
    0.95,
    8
  );

  lightSpot(ctx, GEO.scrX, HIT_TOP_RAY, 20, toScreenA);
  lightSpot(ctx, GEO.scrX, HIT_BOT_RAY, 20, toScreenB);

  // 交叉点高亮
  if (showImage > 0) {
    ctx.save();
    ctx.globalAlpha = showImage * 0.9;
    ctx.strokeStyle = filmColors().accent;
    ctx.lineWidth = 3;
    ctx.setLineDash([9, 9]);
    ctx.beginPath();
    ctx.arc(GEO.holeX, GEO.holeY, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 屏上的像：上下两点的连线，倒着
    ctx.save();
    ctx.globalAlpha = showImage;
    ctx.strokeStyle = WARM;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(GEO.scrX, HIT_BOT_RAY);
    ctx.lineTo(GEO.scrX, HIT_TOP_RAY);
    ctx.stroke();

    // 两个端点各画一支小箭头，指向"这里原来是上端/下端"
    ctx.fillStyle = WARM;
    ctx.beginPath();
    ctx.moveTo(GEO.scrX, HIT_BOT_RAY - 14);
    ctx.lineTo(GEO.scrX - 11, HIT_BOT_RAY + 4);
    ctx.lineTo(GEO.scrX + 11, HIT_BOT_RAY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();

  // 标注贴着屏上两个光斑走，别和底部字幕挤在一起
  label(ctx, '上端的光落在这里', GEO.scrX - 152, HIT_TOP_RAY + 8, toScreenA * 0.95, 28);
  label(ctx, '下端的光落在这里', GEO.scrX - 152, HIT_BOT_RAY - 8, toScreenB * 0.95, 28);
  label(ctx, '像倒过来了', GEO.scrX - 30, GEO.scrTop - 46, showImage, 34, '#2F6B2A');
});

// 树荫下的光斑：从上往下看地面。树缝就是小孔，地上的圆斑是太阳的像
FILM.scene('leaves', (u, shot) => {
  const { ctx, W, H } = FILM;
  const t1 = lineTime(shot, 1);
  const t2 = lineTime(shot, 2);

  const groundIn = FILM.ramp(u, 0.1, 1.0);
  const shadeIn = FILM.ramp(u, 0.35, 1.6);
  const spotIn = FILM.ramp(u, t1 - 0.2, t1 + 1.6);
  const markIn = FILM.ramp(u, t2, t2 + 1.2);

  // 地面：暖色的土色，这是从上面看下去的地
  ctx.save();
  ctx.globalAlpha = groundIn;
  const gg = ctx.createLinearGradient(0, 0, W, H);
  gg.addColorStop(0, '#EDE6D2');
  gg.addColorStop(0.55, '#E6DEC7');
  gg.addColorStop(1, '#DDD4BA');
  ctx.fillStyle = gg;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // 树荫：一片连在一起的不规则阴影，不是一个个圆球
  ctx.save();
  ctx.globalAlpha = shadeIn * 0.62;
  ctx.fillStyle = '#2C5326';
  const shade = [
    [170, 120, 430, 350, -0.3],
    [720, 90, 470, 370, 0.22],
    [1310, 150, 450, 350, -0.16],
    [1810, 380, 430, 390, 0.32],
    [280, 560, 470, 390, 0.18],
    [960, 640, 490, 410, -0.24],
    [1650, 830, 450, 370, 0.12],
    [400, 910, 470, 370, -0.14],
    [1120, 1000, 450, 350, 0.26],
    [60, 860, 380, 320, 0.4],
  ];
  shade.forEach(([x, y, rx, ry, rot]) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  // 阳光透过叶缝，在树荫里留下一个个圆斑
  const SPOTS = [
    { x: 520, y: 380, r: 30 },
    { x: 800, y: 430, r: 44 },
    { x: 1120, y: 350, r: 34 },
    { x: 1380, y: 470, r: 38 },
    { x: 660, y: 640, r: 26 },
    { x: 1060, y: 660, r: 32 },
    { x: 1450, y: 700, r: 28 },
  ];
  SPOTS.forEach((spot, index) => {
    const appear = FILM.ramp(u, spotIn - 0.1 + index * 0.12, spotIn + 0.5 + index * 0.12);
    if (appear <= 0) return;
    ctx.save();
    ctx.globalAlpha = appear;
    const g = ctx.createRadialGradient(spot.x, spot.y, 2, spot.x, spot.y, spot.r * 1.9);
    g.addColorStop(0, '#FFFBDF');
    g.addColorStop(0.34, '#FFEDAE');
    g.addColorStop(0.62, 'rgba(242,179,61,0.55)');
    g.addColorStop(1, 'rgba(242,179,61,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, spot.r * 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFCE8';
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, spot.r * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 第 3 句：圈出一个斑，说清它是圆的、是太阳的像
  if (markIn > 0) {
    const m = SPOTS[1];
    ctx.save();
    ctx.globalAlpha = markIn;
    ctx.strokeStyle = '#FFF6C9';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 12]);
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r * 2.5, 0, Math.PI * 2);
    ctx.stroke();

    // 引一条线出来写字，字压在地面上不在树荫里
    ctx.strokeStyle = '#FFF6C9';
    ctx.setLineDash([]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(m.x + m.r * 2.1, m.y + m.r * 1.5);
    ctx.lineTo(1320, 780);
    ctx.stroke();
    ctx.restore();
  }

  label(ctx, '一个个都是圆的', 1430, 792, markIn, 34, '#FFF6C9');
  label(ctx, '不是叶子的形状', 1430, 840, markIn, 30, '#F3E9C4');
});

