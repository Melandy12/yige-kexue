import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Slider } from '@/components/ui/slider';
import {
  BEAM_MAX,
  BEAM_MIN,
  MIRROR_MAX,
  MIRROR_MIN,
  scatterReflection,
  traceReflection,
  type Vec2,
} from '@/three/reflect';
import { cn } from '@/lib/utils';

const BEAM_LENGTH = 7.6;
const REFLECT_LENGTH = 6.4;
const NORMAL_LENGTH = 4.4;

interface Engine {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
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

const toRad = (deg: number) => (deg * Math.PI) / 180;

/** 一段圆柱当光线用：比 Line 粗，孩子看得见 */
function beam(from: THREE.Vector3, to: THREE.Vector3, radius: number, color: string, opacity = 1) {
  const direction = new THREE.Vector3().subVectors(to, from);
  const length = direction.length();
  const geometry = new THREE.CylinderGeometry(radius, radius, Math.max(length, 0.001), 12, 1, true);
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      color,
      transparent: opacity < 1,
      opacity,
      toneMapped: false,
    }),
  );
  mesh.position.copy(from).add(direction.clone().multiplyScalar(0.5));
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.clone().normalize(),
  );
  return mesh;
}

function angleOf(vector: Vec2) {
  return Math.atan2(vector.y, vector.x);
}

function buildContent(engine: Engine, beamAngle: number, mirrorAngle: number, rough: boolean): ViewState {
  const { content, camera, controls, host } = engine;
  clearGroup(content);

  const trace = traceReflection(mirrorAngle, beamAngle);

  // 镜面：躺平在 xz 平面，绕 z 轴整体转过 mirrorAngle
  const mirrorGroup = new THREE.Group();
  mirrorGroup.rotation.z = toRad(mirrorAngle);
  content.add(mirrorGroup);

  const boardGeometry = new THREE.BoxGeometry(7.4, 0.14, 4.8);
  const board = rough
    ? new THREE.Mesh(
        boardGeometry,
        new THREE.MeshStandardMaterial({ color: '#efece0', roughness: 0.95, metalness: 0.02 }),
      )
    : new THREE.Mesh(boardGeometry, [
        // +x / -x / +y / -y / +z / -z：只有顶面是亮镜面，四个侧边压深，板才有“厚度”
        new THREE.MeshStandardMaterial({ color: '#a9bcc6', roughness: 0.42 }),
        new THREE.MeshStandardMaterial({ color: '#a9bcc6', roughness: 0.42 }),
        new THREE.MeshPhysicalMaterial({
          color: '#d9e8f0',
          roughness: 0.07,
          metalness: 0.12,
          clearcoat: 1,
          clearcoatRoughness: 0.03,
        }),
        new THREE.MeshStandardMaterial({ color: '#8fa3ac', roughness: 0.7 }),
        new THREE.MeshStandardMaterial({ color: '#a9bcc6', roughness: 0.42 }),
        new THREE.MeshStandardMaterial({ color: '#a9bcc6', roughness: 0.42 }),
      ]);
  board.position.y = -0.08;
  mirrorGroup.add(board);
  mirrorGroup.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(boardGeometry),
      new THREE.LineBasicMaterial({ color: '#7b9099' }),
    ).translateY(-0.08),
  );

  // 镜面上的一条细斜高光，让孩子一眼看出这是“能反光的镜面”，不是一块灰板
  if (!rough) {
    const shineCanvas = document.createElement('canvas');
    shineCanvas.width = 256;
    shineCanvas.height = 256;
    const shineContext = shineCanvas.getContext('2d');
    if (shineContext) {
      const gradient = shineContext.createLinearGradient(0, 0, 256, 256);
      gradient.addColorStop(0, 'rgba(255,255,255,0)');
      gradient.addColorStop(0.44, 'rgba(255,255,255,0)');
      gradient.addColorStop(0.48, 'rgba(255,255,255,0.9)');
      gradient.addColorStop(0.52, 'rgba(255,255,255,0.35)');
      gradient.addColorStop(0.56, 'rgba(255,255,255,0)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      shineContext.fillStyle = gradient;
      shineContext.fillRect(0, 0, 256, 256);
    }
    const shineTexture = new THREE.CanvasTexture(shineCanvas);
    shineTexture.colorSpace = THREE.SRGBColorSpace;
    const shine = new THREE.Mesh(
      new THREE.PlaneGeometry(7.4, 4.8),
      new THREE.MeshBasicMaterial({
        map: shineTexture,
        transparent: true,
        opacity: 0.5,
        toneMapped: false,
        depthWrite: false,
      }),
    );
    shine.rotation.x = -Math.PI / 2;
    shine.position.y = 0.005;
    mirrorGroup.add(shine);
  }

  const origin = new THREE.Vector3(0, 0.02, 0);
  const normalVec = new THREE.Vector3(trace.normal.x, trace.normal.y, 0);
  const incoming = new THREE.Vector3(trace.incoming.x, trace.incoming.y, 0);
  const outgoing = new THREE.Vector3(trace.outgoing.x, trace.outgoing.y, 0);

  // 法线：虚线，从入射点往镜面上方
  const normalEnd = origin.clone().add(normalVec.clone().multiplyScalar(NORMAL_LENGTH));
  const normalGeometry = new THREE.BufferGeometry().setFromPoints([origin, normalEnd]);
  const normalLine = new THREE.Line(
    normalGeometry,
    new THREE.LineDashedMaterial({ color: '#7f9179', dashSize: 0.2, gapSize: 0.16 }),
  );
  normalLine.computeLineDistances();
  content.add(normalLine);

  // 入射光与反射光
  const source = origin.clone().add(incoming.clone().multiplyScalar(-BEAM_LENGTH));
  content.add(beam(source, origin, 0.055, '#ffffff'));

  if (rough) {
    scatterReflection(mirrorAngle, beamAngle).forEach((ray) => {
      const end = origin
        .clone()
        .add(new THREE.Vector3(ray.x, ray.y, 0).multiplyScalar(REFLECT_LENGTH * 0.62));
      content.add(beam(origin, end, 0.028, '#F5B841', 0.32));
    });
  } else {
    const end = origin.clone().add(outgoing.clone().multiplyScalar(REFLECT_LENGTH));
    content.add(beam(origin, end, 0.055, '#F5B841'));
  }

  // 光源与入射点
  const sourceBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 20, 16),
    new THREE.MeshBasicMaterial({ color: '#fff8dc', toneMapped: false }),
  );
  sourceBall.position.copy(source);
  sourceBall.position.y = Math.max(sourceBall.position.y, 0.2);
  content.add(sourceBall);

  const hitBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 16, 12),
    new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
  );
  hitBall.position.set(0, 0.06, 0);
  content.add(hitBall);

  // 两个角的扇形弧，画在光线与法线之间
  const normalAngle = angleOf(trace.normal);
  const incomingBackAngle = angleOf({ x: -trace.incoming.x, y: -trace.incoming.y });
  const outgoingAngle = angleOf(trace.outgoing);

  const addArc = (from: number, to: number, color: string, opacity: number) => {
    const start = Math.min(from, to);
    const span = Math.abs(to - from);
    if (span < 0.01) return;
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(1.62, 1.71, 48, 1, 0, span),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    mesh.rotation.z = start;
    content.add(mesh);
  };

  if (trace.incidence > 1.2) {
    addArc(normalAngle, incomingBackAngle, '#5d9fbe', 0.95);
    addArc(normalAngle, outgoingAngle, '#e0a02c', 0.95);
  }

  const box = new THREE.Box3().setFromObject(content);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const aspect = Math.max(0.2, host.clientWidth / Math.max(1, host.clientHeight));
  const viewHeight = Math.max(size.y * 1.5, (size.x / aspect) * 1.08, size.z * 1.05, 7.6);

  controls.target.copy(center);
  const viewDir = new THREE.Vector3(0, 9.4, 13.6).normalize();
  const distance = viewHeight / (2 * Math.tan(THREE.MathUtils.degToRad(38) / 2));
  camera.position.copy(center).addScaledVector(viewDir, distance);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  controls.update();

  return { center: center.clone(), viewHeight };
}

export default function ReflectionLab() {
  const [beamAngle, setBeamAngle] = useState(34);
  const [mirrorAngle, setMirrorAngle] = useState(0);
  const [rough, setRough] = useState(false);

  const hostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<Engine | null>(null);
  const viewRef = useRef<ViewState | null>(null);

  const trace = traceReflection(mirrorAngle, beamAngle);
  const paramsRef = useRef({ beamAngle, mirrorAngle, rough });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 500);
    camera.position.set(0, 6.5, 15);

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
    controls.minPolarAngle = Math.PI * 0.18;
    controls.maxPolarAngle = Math.PI * 0.46;

    scene.add(new THREE.AmbientLight(0xffffff, 2.1));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(4, 12, 14);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xd9ecff, 1.1);
    rimLight.position.set(-10, 5, -8);
    scene.add(rimLight);

    const content = new THREE.Group();
    scene.add(content);

    const engine: Engine = { renderer, scene, camera, controls, content, host };
    engineRef.current = engine;
    const current = paramsRef.current;
    viewRef.current = buildContent(engine, current.beamAngle, current.mirrorAngle, current.rough);

    const resize = () => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      const view = viewRef.current;
      if (!view) return;
      camera.aspect = width / height;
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
    paramsRef.current = { beamAngle, mirrorAngle, rough };
    const engine = engineRef.current;
    if (!engine) return;
    viewRef.current = buildContent(engine, beamAngle, mirrorAngle, rough);
  }, [beamAngle, mirrorAngle, rough]);

  const resetView = () => {
    const engine = engineRef.current;
    const view = viewRef.current;
    if (!engine || !view) return;
    engine.controls.target.copy(view.center);
    const viewDir = new THREE.Vector3(0, 9.4, 13.6).normalize();
    const distance = view.viewHeight / (2 * Math.tan(THREE.MathUtils.degToRad(38) / 2));
    engine.camera.position.copy(view.center).addScaledVector(viewDir, distance);
    engine.camera.updateProjectionMatrix();
    engine.controls.update();
  };

  const hint = trace.grazing
    ? '这个角度，光几乎贴着镜面滑过去了。再斜一点点，入射角就超过 90 度 —— 那已经不是“照到镜面上”，而是照到镜子背面了。'
    : mirrorAngle !== 0
      ? `镜子转了 ${Math.abs(mirrorAngle)} 度，反射光就转了约 ${Math.abs(mirrorAngle) * 2} 度 —— 镜子动一点，光路动两点，所以用镜子瞄准特别灵敏。`
      : '入射光线、反射光线、法线，三条线在同一个平面里；两个角都从法线量起，永远相等。';

  return (
    <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_286px]">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-[linear-gradient(150deg,#EFF6E4,#E3EFD8_55%,#DCEAD3)]">
        <div ref={hostRef} className="h-[400px] w-full md:h-[470px]" />
        <p className="pointer-events-none absolute left-4 top-3 text-[13px] text-muted-foreground">
          拖动可转视角 · 滚轮可缩放 · 虚线是法线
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
          {rough ? '粗糙面 · 漫反射' : '镜面 · 镜面反射'}
        </span>
      </div>

      <aside className="space-y-4 rounded-2xl border border-border bg-card p-4">
        <div>
          <div className="flex items-baseline justify-between">
            <span className="text-[15px]">光的入射方向</span>
            <span className="text-[15px] tabular-nums text-primary">{beamAngle}°</span>
          </div>
          <Slider
            className="mt-2.5"
            value={[beamAngle]}
            min={BEAM_MIN}
            max={BEAM_MAX}
            step={1}
            onValueChange={(value) => setBeamAngle(value[0])}
          />
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <span className="text-[15px]">镜子转角</span>
            <span className="text-[15px] tabular-nums text-primary">{mirrorAngle}°</span>
          </div>
          <Slider
            className="mt-2.5"
            value={[mirrorAngle]}
            min={MIRROR_MIN}
            max={MIRROR_MAX}
            step={1}
            onValueChange={(value) => setMirrorAngle(value[0])}
          />
        </div>

        <div>
          <p className="text-[15px]">表面</p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => setRough(false)}
              className={cn(
                'flex-1 rounded-full border px-2 py-1.5 text-[14px] transition-colors',
                !rough
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-muted-foreground hover:bg-accent',
              )}
            >
              镜面
            </button>
            <button
              type="button"
              onClick={() => setRough(true)}
              className={cn(
                'flex-1 rounded-full border px-2 py-1.5 text-[14px] transition-colors',
                rough
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-muted-foreground hover:bg-accent',
              )}
            >
              粗糙面
            </button>
          </div>
        </div>

        <dl className="space-y-1.5 rounded-xl bg-secondary/70 p-3 text-[13.5px] text-muted-foreground">
          <div className="flex justify-between">
            <dt>入射角</dt>
            <dd className="tabular-nums text-foreground">{trace.incidence.toFixed(1)}°</dd>
          </div>
          <div className="flex justify-between">
            <dt>反射角</dt>
            <dd className="tabular-nums text-foreground">{trace.reflection.toFixed(1)}°</dd>
          </div>
          <div className="flex justify-between">
            <dt>光总共转过的角</dt>
            <dd className="tabular-nums text-foreground">{trace.deflection.toFixed(1)}°</dd>
          </div>
        </dl>

        <p className="text-[13.5px] leading-6 text-muted-foreground">{hint}</p>
      </aside>
    </div>
  );
}
