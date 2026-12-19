import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Slider } from '@/components/ui/slider';

const SPEEDS = [
  { name: '钢轨', speed: 5000, tint: 'bg-[#8fa6b5]' },
  { name: '水', speed: 1500, tint: 'bg-[#79b3c9]' },
  { name: '空气', speed: 340, tint: 'bg-[#7fbf4f]' },
];

const BELL_Y = 1.15;
const MAX_RIPPLE = 1.52;

interface Engine {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  controls: OrbitControls;
  content: THREE.Group;
  host: HTMLDivElement;
}

interface TravelScene {
  update: (vacuum: number, elapsed: number) => void;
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

const RIPPLE_COUNT = 3;

function buildScene(engine: Engine): TravelScene {
  const { content, camera, controls, host } = engine;
  clearGroup(content);

  // 底座
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.86, 1.96, 0.24, 40),
    new THREE.MeshStandardMaterial({ color: '#8a6a4b', roughness: 0.62 }),
  );
  base.position.y = 0.12;
  content.add(base);

  // 玻璃罩：开口圆筒 + 半球顶，双面渲染、关掉深度写入，免得把里面的铃挡黑
  const glassMaterial = new THREE.MeshPhysicalMaterial({
    color: '#cfe6f2',
    transparent: true,
    opacity: 0.14,
    roughness: 0.06,
    metalness: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(1.7, 1.7, 2.4, 44, 1, true),
    glassMaterial,
  );
  tube.position.y = 1.44;
  tube.renderOrder = 12;
  content.add(tube);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.7, 44, 22, 0, Math.PI * 2, 0, Math.PI / 2),
    glassMaterial,
  );
  dome.position.y = 2.64;
  dome.renderOrder = 12;
  content.add(dome);

  // 罩子的轮廓线，纯透明玻璃在浅色背景上会看不见
  [0.24, 2.64].forEach((height) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.7, 0.014, 6, 64),
      new THREE.MeshBasicMaterial({ color: '#9fbccb', transparent: true, opacity: 0.8 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = height;
    content.add(ring);
  });

  // 罩里的电铃
  const bellMaterial = new THREE.MeshStandardMaterial({
    color: '#e8b84b',
    metalness: 0.7,
    roughness: 0.3,
  });
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.4, 28, 20), bellMaterial);
  bell.position.y = BELL_Y;
  bell.scale.y = 1.08;
  content.add(bell);

  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, BELL_Y - 0.24, 16),
    new THREE.MeshStandardMaterial({ color: '#7b8b93', metalness: 0.6, roughness: 0.4 }),
  );
  post.position.y = (BELL_Y + 0.24) / 2 - 0.1;
  content.add(post);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), bellMaterial);
  cap.position.y = BELL_Y + 0.46;
  content.add(cap);

  // 声波：三个向外扩散的网格球，真空度越高越淡、越扩不出去
  const ripples: THREE.Mesh[] = [];
  for (let index = 0; index < RIPPLE_COUNT; index += 1) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 14, 9),
      new THREE.MeshBasicMaterial({
        color: '#63a83c',
        wireframe: true,
        transparent: true,
        opacity: 0.4,
        toneMapped: false,
      }),
    );
    mesh.position.y = BELL_Y;
    content.add(mesh);
    ripples.push(mesh);
  }

  const update = (vacuum: number, elapsed: number) => {
    const strength = Math.max(0, 1 - vacuum);
    ripples.forEach((mesh, index) => {
      // 气压越低，波纹越“短命”：空气少了，振动传不出去
      const reach = 0.35 + MAX_RIPPLE * strength;
      const cycle = ((elapsed * (0.42 + strength * 0.5) + index / RIPPLE_COUNT) % 1 + 1) % 1;
      const radius = 0.4 + cycle * (reach - 0.4);
      const fade = (1 - cycle) * strength * 0.55;
      mesh.visible = fade > 0.012;
      mesh.scale.setScalar(radius);
      const material = mesh.material as THREE.MeshBasicMaterial;
      material.opacity = fade;
    });
  };

  update(0, 0);

  const box = new THREE.Box3().setFromObject(content);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const aspect = Math.max(0.2, host.clientWidth / Math.max(1, host.clientHeight));
  const viewHeight = Math.max(size.y * 1.28, (size.x / aspect) * 1.06, 6.4);

  controls.target.copy(center);
  camera.position.copy(center).add(new THREE.Vector3(4, 4.4, 15));
  camera.zoom = 1;
  camera.left = (-viewHeight * aspect) / 2;
  camera.right = (viewHeight * aspect) / 2;
  camera.top = viewHeight / 2;
  camera.bottom = -viewHeight / 2;
  camera.updateProjectionMatrix();
  controls.update();

  return { update, center: center.clone(), viewHeight };
}

export default function TravelLab() {
  const [vacuum, setVacuum] = useState(0.2);

  const hostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<Engine | null>(null);
  const sceneRef = useRef<TravelScene | null>(null);
  const vacuumRef = useRef(vacuum);
  const elapsedRef = useRef(0);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 400);
    camera.position.set(4, 4.4, 15);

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
    controls.minPolarAngle = Math.PI * 0.26;
    controls.maxPolarAngle = Math.PI * 0.5;

    scene.add(new THREE.AmbientLight(0xffffff, 2));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(5, 12, 12);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xd9ecff, 1.2);
    rimLight.position.set(-10, 4, -8);
    scene.add(rimLight);

    const content = new THREE.Group();
    scene.add(content);

    const engine: Engine = { renderer, scene, camera, controls, content, host };
    engineRef.current = engine;
    sceneRef.current = buildScene(engine);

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
    let elapsed = 0;
    let frame = 0;
    const tick = () => {
      elapsed += Math.min(clock.getDelta(), 0.05);
      elapsedRef.current = elapsed;
      sceneRef.current?.update(vacuumRef.current, elapsed);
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
    vacuumRef.current = vacuum;
    // 页面切到后台时浏览器会暂停 rAF，滑块改完得自己同步一次数据并补画一帧
    const engine = engineRef.current;
    const scene = sceneRef.current;
    if (!engine || !scene) return;
    scene.update(vacuum, elapsedRef.current);
    engine.renderer.render(engine.scene, engine.camera);
  }, [vacuum]);

  const resetView = () => {
    const engine = engineRef.current;
    const view = sceneRef.current;
    if (!engine || !view) return;
    engine.controls.target.copy(view.center);
    engine.camera.position.copy(view.center).add(new THREE.Vector3(4, 4.4, 15));
    engine.camera.zoom = 1;
    engine.camera.updateProjectionMatrix();
    engine.controls.update();
  };

  const airLeft = Math.round((1 - vacuum) * 100);
  const canHear = vacuum < 0.88;
  const hint = !canHear
    ? '几乎抽空了：铃还在动，可是没有空气替它把振动送出来 —— 声音在真空里传不出去。'
    : vacuum < 0.35
      ? '刚开始抽气，空气还很足，铃声几乎没变。气压要降到原来的一小部分，耳朵才明显觉得轻。'
      : '空气越来越少，波纹越扩越短，铃声越来越轻。等抽到几乎没有空气，就只剩铃在晃，听不见声。';

  return (
    <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_286px]">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-[linear-gradient(150deg,#EFF6E4,#E3EFD8_55%,#DCEAD3)]">
        <div ref={hostRef} className="h-[400px] w-full md:h-[470px]" />
        <p className="pointer-events-none absolute left-4 top-3 text-[13px] text-muted-foreground">
          拖动可转视角 · 滚轮可缩放 · 绿色网格是声波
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
          {canHear ? `空气还剩 ${airLeft}%` : '罩内接近真空'}
        </span>
      </div>

      <aside className="space-y-4 rounded-2xl border border-border bg-card p-4">
        <div>
          <div className="flex items-baseline justify-between">
            <span className="text-[15px]">抽气（真空度）</span>
            <span className="text-[15px] tabular-nums text-primary">
              {Math.round(vacuum * 100)}%
            </span>
          </div>
          <Slider
            className="mt-2.5"
            value={[vacuum]}
            min={0}
            max={1}
            step={0.01}
            onValueChange={(value) => setVacuum(value[0])}
          />
          <p className="mt-1.5 text-[12.5px] leading-5 text-muted-foreground">
            往右拖是抽气，往左拖是把空气放回来。
          </p>
        </div>

        <dl className="space-y-1.5 rounded-xl bg-secondary/70 p-3 text-[13.5px] text-muted-foreground">
          <div className="flex justify-between">
            <dt>罩内空气</dt>
            <dd className="tabular-nums text-foreground">{airLeft}%</dd>
          </div>
          <div className="flex justify-between">
            <dt>铃声强度</dt>
            <dd className="tabular-nums text-foreground">{airLeft}%</dd>
          </div>
          <div className="flex justify-between">
            <dt>听不听得见</dt>
            <dd className={canHear ? 'text-foreground' : 'text-primary'}>
              {canHear ? '听得见' : '听不见'}
            </dd>
          </div>
        </dl>

        <div>
          <p className="text-[15px]">同样走 100 米，声音要多久</p>
          <ul className="mt-2 space-y-2">
            {SPEEDS.map((item) => {
              const seconds = 100 / item.speed;
              return (
                <li key={item.name} className="text-[13.5px] text-muted-foreground">
                  <div className="flex items-baseline justify-between">
                    <span>{item.name}</span>
                    <span className="tabular-nums text-foreground">
                      {seconds < 0.1 ? seconds.toFixed(3) : seconds.toFixed(2)} 秒
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className={`h-full rounded-full ${item.tint}`}
                      style={{ width: `${Math.max(12, (item.speed / 5000) * 100)}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-[12.5px] leading-5 text-muted-foreground">
            固体里跑得最快，气体里最慢。这也是趴在钢轨上能提前听见火车的原因。
          </p>
        </div>

        <p className="text-[13.5px] leading-6 text-muted-foreground">{hint}</p>
      </aside>
    </div>
  );
}
