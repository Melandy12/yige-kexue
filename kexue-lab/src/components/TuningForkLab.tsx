import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Slider } from '@/components/ui/slider';
import {
  FREQ_MAX,
  FREQ_MIN,
  SLOW_FACTOR,
  noteName,
  visualWavelength,
  wavelengthCm,
} from '@/three/sound';

const FORK_X = -4.2;
const FORK_Y = 0.35;
const PARTICLE_START = -3.5;
const PARTICLE_STEP = 0.155;
const PARTICLE_COUNT = 46;
/** 三排空气小球，落在音叉两条叉股的中间高度，看起来才是音叉把空气推出去 */
const ROW_OFFSETS = [0.85, 1.33, 1.81];

interface Engine {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  controls: OrbitControls;
  content: THREE.Group;
  host: HTMLDivElement;
}

interface SoundParams {
  freq: number;
  amp: number;
}

interface SoundScene {
  update: (params: SoundParams, phase: number) => void;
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

/** 音叉的一条臂：从顶端的直臂，往下弯进 U 形底。坐标以 U 形底中心为原点 */
function tineCurve(side: 1 | -1) {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.5, 2.3, 0),
    new THREE.Vector3(side * 0.5, 1.3, 0),
    new THREE.Vector3(side * 0.48, 0.5, 0),
    new THREE.Vector3(side * 0.3, 0.14, 0),
    new THREE.Vector3(side * 0.1, 0.01, 0),
    new THREE.Vector3(0, 0, 0),
  ]);
}

function buildScene(engine: Engine, params: SoundParams): SoundScene {
  const { content, camera, controls, host } = engine;
  clearGroup(content);

  const metal = new THREE.MeshStandardMaterial({
    color: '#aab8c0',
    metalness: 0.75,
    roughness: 0.28,
  });

  // 音叉：两臂各成一个组，绕 U 形底开合，顶端摆得最明显
  const fork = new THREE.Group();
  fork.position.set(FORK_X, FORK_Y, 0);
  content.add(fork);

  const arms: THREE.Group[] = [];
  ([-1, 1] as const).forEach((side) => {
    const arm = new THREE.Group();
    const geometry = new THREE.TubeGeometry(tineCurve(side), 56, 0.105, 12, false);
    arm.add(new THREE.Mesh(geometry, metal));
    fork.add(arm);
    arms.push(arm);
  });

  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -0.6, 0),
    new THREE.Vector3(0, -1.2, 0),
  ]);
  fork.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 24, 0.085, 10, false), metal));

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.5, 0.16, 28),
    new THREE.MeshStandardMaterial({ color: '#8a6a4b', roughness: 0.65 }),
  );
  base.position.set(FORK_X, FORK_Y - 1.25, 0);
  content.add(base);

  // 音叉周围被推动的空气：一排小球，压缩的地方自然挤在一起
  const particleGeometry = new THREE.SphereGeometry(0.062, 12, 10);
  const particleMaterial = new THREE.MeshBasicMaterial({ color: '#4c8c3f' });
  const rows = ROW_OFFSETS.length;
  const particles = new THREE.InstancedMesh(
    particleGeometry,
    particleMaterial,
    PARTICLE_COUNT * rows,
  );
  particles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  content.add(particles);

  const restX: number[] = [];
  const restY: number[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let index = 0; index < PARTICLE_COUNT; index += 1) {
      restX.push(PARTICLE_START + index * PARTICLE_STEP);
      restY.push(ROW_OFFSETS[row]);
    }
  }

  const dummy = new THREE.Object3D();
  const applyParticles = (freq: number, amp: number, phase: number) => {
    const k = (Math.PI * 2) / visualWavelength(freq);
    const swing = 0.02 + amp * 0.3;

    for (let index = 0; index < restX.length; index += 1) {
      const x = restX[index];
      const shift = swing * Math.sin(k * (x - PARTICLE_START) - phase);
      dummy.position.set(x + shift, restY[index], 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      particles.setMatrixAt(index, dummy.matrix);
    }
    particles.instanceMatrix.needsUpdate = true;
  };

  const applyArms = (amp: number, phase: number) => {
    const swing = (0.8 + amp * 6) * (Math.PI / 180);
    const offset = swing * Math.sin(phase);
    arms[0].rotation.z = -offset;
    arms[1].rotation.z = offset;
  };

  applyParticles(params.freq, params.amp, 0);
  applyArms(params.amp, 0);

  const box = new THREE.Box3().setFromObject(content);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const aspect = Math.max(0.2, host.clientWidth / Math.max(1, host.clientHeight));
  const viewHeight = Math.max(size.y * 1.5, (size.x / aspect) * 1.05, 6.6);

  controls.target.copy(center);
  camera.position.copy(center).add(new THREE.Vector3(5, 4.5, 48));
  camera.zoom = 1;
  camera.left = (-viewHeight * aspect) / 2;
  camera.right = (viewHeight * aspect) / 2;
  camera.top = viewHeight / 2;
  camera.bottom = -viewHeight / 2;
  camera.updateProjectionMatrix();
  controls.update();

  return {
    update: (next, phase) => {
      applyArms(next.amp, phase);
      applyParticles(next.freq, next.amp, phase);
    },
    center: center.clone(),
    viewHeight,
  };
}

export default function TuningForkLab() {
  const [freq, setFreq] = useState(440);
  const [amp, setAmp] = useState(0.55);

  const hostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<Engine | null>(null);
  const sceneRef = useRef<SoundScene | null>(null);
  const paramsRef = useRef<SoundParams>({ freq, amp });
  const phaseRef = useRef(0);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 400);
    camera.position.set(5, 4.5, 48);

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
    controls.minPolarAngle = Math.PI * 0.34;
    controls.maxPolarAngle = Math.PI * 0.6;

    scene.add(new THREE.AmbientLight(0xffffff, 2.1));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
    keyLight.position.set(5, 12, 18);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xd9ecff, 1.1);
    rimLight.position.set(-12, 3, -10);
    scene.add(rimLight);

    const content = new THREE.Group();
    scene.add(content);

    const engine: Engine = { renderer, scene, camera, controls, content, host };
    engineRef.current = engine;
    sceneRef.current = buildScene(engine, paramsRef.current);

    const resize = () => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      const view = sceneRef.current;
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

    const clock = new THREE.Clock();
    let frame = 0;
    const tick = () => {
      const delta = Math.min(clock.getDelta(), 0.05);
      const current = paramsRef.current;
      phaseRef.current += delta * Math.PI * 2 * (current.freq / SLOW_FACTOR);
      sceneRef.current?.update(current, phaseRef.current);
      controls.update();
      renderer.render(scene, camera);
      frame = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      engineRef.current = null;
      sceneRef.current = null;
      clearGroup(content);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(() => {
    paramsRef.current = { freq, amp };
  }, [freq, amp]);

  const resetView = () => {
    const engine = engineRef.current;
    const view = sceneRef.current;
    if (!engine || !view) return;
    engine.controls.target.copy(view.center);
    engine.camera.position.copy(view.center).add(new THREE.Vector3(5, 4.5, 48));
    engine.camera.zoom = 1;
    engine.camera.updateProjectionMatrix();
    engine.controls.update();
  };

  const hint =
    freq >= 640
      ? '频率拉到高处，空气挤得一阵紧一阵，耳朵收到的是又细又尖的声音 —— 这就是「高音」。'
      : freq <= 260
        ? '频率压低，同样的空气被推得慢、间距宽，听起来就是「低音」，像大鼓那一下的「咚」。'
        : '同一个音叉，振动快慢变，音高就变；振动幅度变，声音的强弱才变。这两件事经常被孩子混成一件。';

  return (
    <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_286px]">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-[linear-gradient(150deg,#EFF6E4,#E3EFD8_55%,#DCEAD3)]">
        <div ref={hostRef} className="h-[400px] w-full md:h-[470px]" />
        <p className="pointer-events-none absolute left-4 top-3 text-[13px] text-muted-foreground">
          拖动可转视角 · 滚轮可缩放 · 绿色小球是空气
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
          真实每秒振 {Math.round(freq)} 次 · 画面放慢约 {SLOW_FACTOR} 倍
        </span>
      </div>

      <aside className="space-y-4 rounded-2xl border border-border bg-card p-4">
        <div>
          <div className="flex items-baseline justify-between">
            <span className="text-[15px]">音高（振动快慢）</span>
            <span className="text-[15px] tabular-nums text-primary">{noteName(freq)}</span>
          </div>
          <Slider
            className="mt-2.5"
            value={[freq]}
            min={FREQ_MIN}
            max={FREQ_MAX}
            step={2}
            onValueChange={(value) => setFreq(value[0])}
          />
          <p className="mt-1.5 text-[12.5px] leading-5 text-muted-foreground">
            每秒 {Math.round(freq)} 次，也就是 {Math.round(freq)} 赫兹。
          </p>
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <span className="text-[15px]">响度（振动幅度）</span>
            <span className="text-[15px] tabular-nums text-primary">
              {Math.round(amp * 100)}%
            </span>
          </div>
          <Slider
            className="mt-2.5"
            value={[amp]}
            min={0.08}
            max={1}
            step={0.01}
            onValueChange={(value) => setAmp(value[0])}
          />
          <p className="mt-1.5 text-[12.5px] leading-5 text-muted-foreground">
            幅度大，声音响；幅度小，声音轻。但音高一点没变。
          </p>
        </div>

        <dl className="space-y-1.5 rounded-xl bg-secondary/70 p-3 text-[13.5px] text-muted-foreground">
          <div className="flex justify-between">
            <dt>振动频率</dt>
            <dd className="tabular-nums text-foreground">{Math.round(freq)} 赫兹</dd>
          </div>
          <div className="flex justify-between">
            <dt>空气中的波长</dt>
            <dd className="tabular-nums text-foreground">{wavelengthCm(freq).toFixed(0)} 厘米</dd>
          </div>
          <div className="flex justify-between">
            <dt>画面示意波长</dt>
            <dd className="tabular-nums text-foreground">
              {visualWavelength(freq).toFixed(1)} 格
            </dd>
          </div>
        </dl>

        <p className="text-[13.5px] leading-6 text-muted-foreground">{hint}</p>
      </aside>
    </div>
  );
}
