import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Slider } from '@/components/ui/slider';
import { GLASSES, SPECTRUM, traceSpectrum, type GlassKey, type TraceResult } from '@/three/prism';
import { cn } from '@/lib/utils';

const SCREEN_X = 9.5;
const APEX_MIN = 30;
const APEX_MAX = 68;
const AMP_MIN = 2;
const AMP_MAX = 14;

interface Engine {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  controls: OrbitControls;
  content: THREE.Group;
  host: HTMLDivElement;
}

interface ViewState {
  center: THREE.Vector3;
  viewHeight: number;
}

function disposeTree(root: THREE.Object3D) {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    mesh.geometry?.dispose?.();
    const material = mesh.material;
    if (Array.isArray(material)) material.forEach((item) => item.dispose());
    else material?.dispose?.();
  });
}

function clearGroup(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    disposeTree(child);
  }
}

const toVec3 = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);

function pathCurve(points: THREE.Vector3[]) {
  const path = new THREE.CurvePath<THREE.Vector3>();
  for (let index = 0; index < points.length - 1; index += 1) {
    path.add(new THREE.LineCurve3(points[index], points[index + 1]));
  }
  return path;
}

/**
 * 波长（nm）转 RGB，CIE 可见光谱的常用近似。
 * 用它逐像素取色，比拿七个颜色做线性插值自然得多：
 * 线性插值会在橙黄、青蓝交界处出现一道硬边，看着像拼接的色块。
 */
function wavelengthToRgb(nm: number): [number, number, number] {
  let r = 0;
  let g = 0;
  let b = 0;

  if (nm < 440) {
    r = -(nm - 440) / 60;
    b = 1;
  } else if (nm < 490) {
    g = (nm - 440) / 50;
    b = 1;
  } else if (nm < 510) {
    g = 1;
    b = -(nm - 510) / 20;
  } else if (nm < 580) {
    r = (nm - 510) / 70;
    g = 1;
  } else if (nm < 645) {
    r = 1;
    g = -(nm - 645) / 65;
  } else {
    r = 1;
  }

  let factor = 1;
  if (nm < 420) factor = 0.55 + 0.45 * ((nm - 380) / 40);
  else if (nm > 700) factor = 0.55 + 0.45 * ((780 - nm) / 80);

  const gamma = 0.82;
  return [
    255 * Math.pow(Math.max(0, r) * factor, gamma),
    255 * Math.pow(Math.max(0, g) * factor, gamma),
    255 * Math.pow(Math.max(0, b) * factor, gamma),
  ];
}

/** 同一套取色：扇面、彩带都用它，避免光束落点和彩带出现色差 */
function tintFromBand(nm: number) {
  const [r, g, b] = wavelengthToRgb(nm);
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
}

/** 把一份追迹结果搭成场景内的物体 */
function buildContent(engine: Engine, trace: TraceResult): ViewState {
  const { content, camera, controls, host } = engine;
  clearGroup(content);

  const { geometry: prism, entry, paths } = trace;
  const screenYs = paths.map((item) => item.screenY);
  const minY = screenYs.length ? Math.min(...screenYs) : -1;
  const maxY = screenYs.length ? Math.max(...screenYs) : 1;
  const centerY = (minY + maxY) / 2;

  // 棱镜本体：顶角直接决定三角形，挤出一个有厚度的实心块
  const shape = new THREE.Shape();
  shape.moveTo(prism.top.x, prism.top.y);
  shape.lineTo(prism.left.x, prism.left.y);
  shape.lineTo(prism.right.x, prism.right.y);
  shape.closePath();
  const depth = 2;
  const prismGeometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  prismGeometry.translate(0, 0, -depth / 2);
  content.add(
    new THREE.Mesh(
      prismGeometry,
      new THREE.MeshPhysicalMaterial({
        color: '#cfeaf7',
        transparent: true,
        opacity: 0.55,
        roughness: 0.05,
        metalness: 0.02,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        side: THREE.DoubleSide,
      }),
    ),
  );
  content.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(prismGeometry, 22),
      new THREE.LineBasicMaterial({ color: '#6f9cb2', transparent: true, opacity: 0.7 }),
    ),
  );

  // 接收屏：刚好包住彩带，别做成一大张纸贴一小条
  const screenH = Math.max(1.8, maxY - minY + 1.05);
  const screenW = 4.6;
  const boardGroup = new THREE.Group();
  boardGroup.position.set(SCREEN_X, centerY, -0.06);
  boardGroup.rotation.y = 0;
  content.add(boardGroup);

  const boardGeometry = new THREE.PlaneGeometry(screenW, screenH);
  boardGroup.add(
    new THREE.Mesh(
      boardGeometry,
      new THREE.MeshBasicMaterial({
        color: '#fffdf3',
        transparent: true,
        opacity: 0.97,
        side: THREE.DoubleSide,
      }),
    ),
  );
  boardGroup.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(boardGeometry),
      new THREE.LineBasicMaterial({ color: '#cbd7c1' }),
    ),
  );

  // 光源与入射白光
  if (paths.length > 0) {
    const start = paths[0].points[0];
    const source = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 18, 18),
      new THREE.MeshBasicMaterial({ color: '#ffe9a8', toneMapped: false }),
    );
    source.position.set(start.x, start.y, 0);
    content.add(source);

    content.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(
          pathCurve([toVec3(start.x, start.y), toVec3(entry.x, entry.y)]),
          20,
          0.11,
          10,
          false,
        ),
        new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
      ),
    );
  }

  // 七色光路：相邻两条之间用三角形面填满，顶点色按波长取，色与色之间自然过渡。
  // 早先是七根独立的光管，管与管之间会露出一道背景缝，看着像七根彩色塑料条。
  const lanes = paths.map((item) => item.points.map((point) => toVec3(point.x, point.y)));
  const lanesUniform = lanes.length > 1 && lanes.every((lane) => lane.length === lanes[0].length);

  if (lanesUniform) {
    // 七条光线之间再按波长插几层，让扇形内部每一处颜色都跟屏上彩带一一对应。
    // 只连七条线的话，两线中间是 RGB 线性插值，跟彩带的连续光谱对不上，看着就是色差。
    const SUB = 5;
    const dense: { points: THREE.Vector3[]; nm: number }[] = [];

    for (let i = 0; i < lanes.length; i += 1) {
      dense.push({ points: lanes[i], nm: paths[i].band.nm });
      if (i === lanes.length - 1) continue;

      const nmNear = paths[i].band.nm;
      const nmFar = paths[i + 1].band.nm;
      for (let s = 1; s < SUB; s += 1) {
        const weight = s / SUB;
        dense.push({
          nm: nmNear + (nmFar - nmNear) * weight,
          points: lanes[i].map((point, index) => point.clone().lerp(lanes[i + 1][index], weight)),
        });
      }
    }

    const positions: number[] = [];
    const colors: number[] = [];
    const tints = dense.map((item) => tintFromBand(item.nm));

    for (let i = 0; i < dense.length - 1; i += 1) {
      const tintA = tints[i];
      const tintB = tints[i + 1];
      const laneA = dense[i].points;
      const laneB = dense[i + 1].points;

      for (let j = 0; j < laneA.length - 1; j += 1) {
        const a0 = laneA[j];
        const a1 = laneA[j + 1];
        const b0 = laneB[j];
        const b1 = laneB[j + 1];

        positions.push(a0.x, a0.y, a0.z, b0.x, b0.y, b0.z, b1.x, b1.y, b1.z);
        colors.push(tintA.r, tintA.g, tintA.b, tintB.r, tintB.g, tintB.b, tintB.r, tintB.g, tintB.b);

        positions.push(a0.x, a0.y, a0.z, b1.x, b1.y, b1.z, a1.x, a1.y, a1.z);
        colors.push(tintA.r, tintA.g, tintA.b, tintB.r, tintB.g, tintB.b, tintA.r, tintA.g, tintA.b);
      }
    }

    const fanGeometry = new THREE.BufferGeometry();
    fanGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    fanGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    content.add(
      new THREE.Mesh(
        fanGeometry,
        new THREE.MeshBasicMaterial({
          vertexColors: true,
          side: THREE.DoubleSide,
          toneMapped: false,
        }),
      ),
    );
  } else {
    paths.forEach((item) => {
      content.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(
            pathCurve(item.points.map((point) => toVec3(point.x, point.y))),
            90,
            0.075,
            10,
            false,
          ),
          new THREE.MeshBasicMaterial({ color: item.band.hex, toneMapped: false }),
        ),
      );
    });
  }

  // 屏上的彩虹带：按落点位置把波长连续插值，逐像素取色，避免七个色标之间出现硬分界
  const bandCanvas = document.createElement('canvas');
  bandCanvas.width = 4;
  bandCanvas.height = 512;
  const bandContext = bandCanvas.getContext('2d');
  if (bandContext && paths.length > 0) {
    const span = Math.max(0.001, maxY - minY);
    const stops = paths
      .map((item) => ({ t: (maxY - item.screenY) / span, nm: item.band.nm }))
      .sort((a, b) => a.t - b.t);

    for (let y = 0; y < bandCanvas.height; y += 1) {
      const t = y / (bandCanvas.height - 1);
      let nm = stops[0].nm;
      for (let i = 0; i < stops.length - 1; i += 1) {
        const near = stops[i];
        const far = stops[i + 1];
        if (t <= far.t) {
          const ratio = far.t - near.t > 1e-6 ? (t - near.t) / (far.t - near.t) : 0;
          nm = near.nm + (far.nm - near.nm) * Math.min(1, Math.max(0, ratio));
          break;
        }
        nm = far.nm;
      }
      const [r, g, b] = wavelengthToRgb(nm);
      // 两端做一点衰减，别让彩带像贴上去的硬边
      const edge = Math.min(1, y / 26, (bandCanvas.height - 1 - y) / 26);
      bandContext.fillStyle = `rgba(${r.toFixed(0)},${g.toFixed(0)},${b.toFixed(0)},${edge.toFixed(3)})`;
      bandContext.fillRect(0, y, bandCanvas.width, 1);
    }
  }
  const bandTexture = new THREE.CanvasTexture(bandCanvas);
  bandTexture.colorSpace = THREE.SRGBColorSpace;
  bandTexture.minFilter = THREE.LinearFilter;
  bandTexture.magFilter = THREE.LinearFilter;
  const bandMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, Math.max(0.7, maxY - minY + 0.24)),
    new THREE.MeshBasicMaterial({
      map: bandTexture,
      toneMapped: false,
      side: THREE.DoubleSide,
      transparent: true,
    }),
  );
  bandMesh.position.set(0, 0, 0.02);
  boardGroup.add(bandMesh);

  // 按内容包围盒定视锥，保证整条光路都在画面里
  const box = new THREE.Box3().setFromObject(content);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const aspect = Math.max(0.2, host.clientWidth / Math.max(1, host.clientHeight));
  const viewHeight = Math.max(size.y * 1.25, (size.x / aspect) * 1.06, 8);

  controls.target.copy(center);
  camera.position.copy(center).add(new THREE.Vector3(8, 6, 64));
  camera.zoom = 1;
  camera.left = (-viewHeight * aspect) / 2;
  camera.right = (viewHeight * aspect) / 2;
  camera.top = viewHeight / 2;
  camera.bottom = -viewHeight / 2;
  camera.updateProjectionMatrix();
  controls.update();

  return { center: center.clone(), viewHeight };
}

export default function DispersionLab() {
  const [apex, setApex] = useState(60);
  const [glass, setGlass] = useState<GlassKey>('crown');
  const [hit, setHit] = useState(0.46);
  const [amplify, setAmplify] = useState(8);

  const hostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<Engine | null>(null);
  const viewRef = useRef<ViewState | null>(null);

  const trace = useMemo(
    () => traceSpectrum(apex, hit, glass, amplify, SCREEN_X),
    [apex, hit, glass, amplify],
  );

  // 给初始化那条路径用的最新参数快照，只在 effect 里写，不在渲染期写
  const traceRef = useRef(trace);

  const yellow = trace.paths.find((item) => item.band.name === '黄');
  const red = trace.paths.find((item) => item.band.name === '红');
  const violet = trace.paths.find((item) => item.band.name === '紫');
  const spreadDeg = red && violet ? violet.deviation - red.deviation : 0;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 400);
    camera.position.set(10, 8, 60);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minZoom = 0.7;
    controls.maxZoom = 3;
    controls.minPolarAngle = Math.PI * 0.3;
    controls.maxPolarAngle = Math.PI * 0.62;

    scene.add(new THREE.AmbientLight(0xffffff, 2.2));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(4, 12, 16);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xd6ecff, 1.2);
    rimLight.position.set(-12, 4, -10);
    scene.add(rimLight);

    const content = new THREE.Group();
    scene.add(content);

    const engine: Engine = { renderer, scene, camera, controls, content, host };
    engineRef.current = engine;
    // 初始化时自己建一次内容，不依赖第二个 effect 的时序
    viewRef.current = buildContent(engine, traceRef.current);

    const resize = () => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      const view = viewRef.current;
      if (!view) return;
      const aspect = width / height;
      camera.left = (-view.viewHeight * aspect) / 2;
      camera.right = (view.viewHeight * aspect) / 2;
      camera.top = view.viewHeight / 2;
      camera.bottom = -view.viewHeight / 2;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    let frame = 0;
    const tick = () => {
      controls.update();
      renderer.render(scene, camera);
      frame = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      engineRef.current = null;
      clearGroup(content);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(() => {
    traceRef.current = trace;
    const engine = engineRef.current;
    if (!engine) return;
    viewRef.current = buildContent(engine, trace);
  }, [trace]);

  const resetView = () => {
    const engine = engineRef.current;
    const view = viewRef.current;
    if (!engine || !view) return;
    engine.controls.target.copy(view.center);
    engine.camera.position.copy(view.center).add(new THREE.Vector3(8, 6, 64));
    engine.camera.zoom = 1;
    engine.camera.updateProjectionMatrix();
    engine.controls.update();
  };

  const hint =
    glass === 'flint'
      ? '换成火石玻璃，同样的顶角，红紫分得比普通玻璃开了将近四倍 —— 是材料自己「挑波长」的结果。'
      : apex <= 40
        ? '顶角收小，七色的转角差也跟着缩小。棱镜大多做成 60°，是分得开、又不太笨重的折中。'
        : '白光本来就是七种颜色混在一起。玻璃对紫光的折射率比红光大约 1.5%，进面折一次、出面再折一次，两次差叠加起来，就在屏幕上拉开了。';

  return (
    <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_286px]">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-[linear-gradient(150deg,#EFF6E4,#E3EFD8_55%,#DCEAD3)]">
        <div ref={hostRef} className="h-[400px] w-full md:h-[470px]" />
        <p className="pointer-events-none absolute left-4 top-3 text-[13px] text-muted-foreground">
          拖动可转视角 · 滚轮可缩放
        </p>
        <div className="absolute bottom-3 left-4 flex gap-2">
          <button
            type="button"
            onClick={resetView}
            className="rounded-full border border-border bg-card/90 px-3 py-1 text-[13px] text-muted-foreground hover:bg-accent"
          >
            回到正面
          </button>
        </div>
        <span className="pointer-events-none absolute bottom-3 right-4 rounded-full bg-card/85 px-2.5 py-1 text-[12.5px] text-muted-foreground">
          色散已放大 {amplify} 倍显示
        </span>
      </div>

      <aside className="space-y-4 rounded-2xl border border-border bg-card p-4">
        <div>
          <div className="flex items-baseline justify-between">
            <span className="text-[15px]">棱镜顶角</span>
            <span className="text-[15px] tabular-nums text-primary">{apex}°</span>
          </div>
          <Slider
            className="mt-2.5"
            value={[apex]}
            min={APEX_MIN}
            max={APEX_MAX}
            step={1}
            onValueChange={(value) => setApex(value[0])}
          />
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <span className="text-[15px]">色散放大</span>
            <span className="text-[15px] tabular-nums text-primary">{amplify}×</span>
          </div>
          <Slider
            className="mt-2.5"
            value={[amplify]}
            min={AMP_MIN}
            max={AMP_MAX}
            step={1}
            onValueChange={(value) => setAmplify(value[0])}
          />
          <p className="mt-1.5 text-[12.5px] leading-5 text-muted-foreground">
            真实的红紫只差 1—2 度，不放大在屏幕上看不清。读数永远是真实值。
          </p>
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <span className="text-[15px]">光打在棱镜</span>
            <span className="text-[15px] tabular-nums text-primary">
              {hit < 0.4 ? '偏上' : hit > 0.6 ? '偏下' : '中间'}
            </span>
          </div>
          <Slider
            className="mt-2.5"
            value={[hit]}
            min={0.16}
            max={0.84}
            step={0.01}
            onValueChange={(value) => setHit(value[0])}
          />
        </div>

        <div>
          <p className="text-[15px]">棱镜材料</p>
          <div className="mt-2 flex gap-2">
            {(Object.keys(GLASSES) as GlassKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setGlass(key)}
                className={cn(
                  'flex-1 rounded-full border px-2 py-1.5 text-[14px] transition-colors',
                  glass === key
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-muted-foreground hover:bg-accent',
                )}
              >
                {GLASSES[key].name}
              </button>
            ))}
          </div>
        </div>

        <dl className="space-y-1.5 rounded-xl bg-secondary/70 p-3 text-[13.5px] text-muted-foreground">
          <div className="flex justify-between">
            <dt>入射角</dt>
            <dd className="tabular-nums text-foreground">{trace.incidenceDeg.toFixed(1)}°</dd>
          </div>
          <div className="flex justify-between">
            <dt>黄光偏折</dt>
            <dd className="tabular-nums text-foreground">
              {yellow ? yellow.deviation.toFixed(1) : '—'}°
            </dd>
          </div>
          <div className="flex justify-between">
            <dt>红紫真实夹角</dt>
            <dd className="tabular-nums text-foreground">{spreadDeg.toFixed(2)}°</dd>
          </div>
        </dl>

        <p className="text-[13.5px] leading-6 text-muted-foreground">{hint}</p>

        <div className="flex flex-wrap gap-1.5">
          {SPECTRUM.map((band) => (
            <span
              key={band.name}
              className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[12.5px] text-muted-foreground"
            >
              <span className="size-2 rounded-full" style={{ backgroundColor: band.hex }} />
              {band.name}
            </span>
          ))}
        </div>
      </aside>
    </div>
  );
}
