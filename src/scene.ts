import { cortex, chassis } from "./projector";
import { orbit } from "./orbit";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  OrthographicCamera,
  Points,
  PointsMaterial,
  Scene,
  Sprite,
  SpriteMaterial,
  Vector3,
  WebGLRenderer,
  CanvasTexture,
} from "three";

import { span, waveLayer } from "./waves";
import { tint } from "./data";
const tau = Math.PI * 2,
  { sin, cos } = Math;
type XYZ = [number, number, number];
function generator() {
  let seed = 712;
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function geometry(vertices: number[], colors?: number[]) {
  const b = new BufferGeometry();
  b.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(vertices), 3),
  );
  if (colors)
    b.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  return b;
}
function wire(obj: Group, vertices: number[], color: string, opacity: number) {
  const m = new LineBasicMaterial({
    color,
    opacity,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  obj.add(new LineSegments(geometry(vertices), m));
  return m;
}
function dots(
  obj: Group,
  v: number[],
  size: number,
  opacity: number,
  color: string,
  c?: number[],
) {
  const m = new PointsMaterial({
    color,
    opacity,
    size,
    transparent: true,
    depthWrite: false,
    vertexColors: !!c,
    blending: AdditiveBlending,
  });
  obj.add(new Points(geometry(v, c), m));
  return m;
}
function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!,
    r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [p, v] of [
    [0, 1],
    [0.16, 0.7],
    [0.45, 0.25],
    [1, 0],
  ])
    r.addColorStop(p, "rgba(255,255,255," + v + ")");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}
function ring(
  v: number[],
  x: number,
  y: number,
  z: number,
  r: number,
  a = 0,
  b = tau,
) {
  const n = Math.ceil((100 * (b - a)) / tau);
  for (let i = 0; i < n; i++) {
    for (const angle of [a + (i * (b - a)) / n, a + ((i + 1) * (b - a)) / n])
      v.push(x + r * cos(angle), y, z + r * sin(angle));
  }
}

export function hologram(
  canvas: HTMLCanvasElement,
  overlay: HTMLCanvasElement,
  labels: HTMLElement[],
  invalidate: () => void,
) {
  const waves = waveLayer(overlay);
  const rand = generator();
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  const scene = new Scene(),
    cam = new OrthographicCamera(-6, 6, 4, -4, 0.05, 80);
  const deck = new Group(),
    brain = new Group(),
    halo = new Group(),
    cloud = new Group();
  scene.add(deck, brain, halo, cloud);
  const y = -1.64,
    texture = glowTexture();
  function glow(
    g: Group,
    pos: XYZ,
    w: number,
    h: number,
    col: string,
    opacity: number,
  ) {
    const s = new Sprite(
      new SpriteMaterial({
        map: texture,
        color: col,
        blending: AdditiveBlending,
        depthWrite: false,
        opacity,
      }),
    );
    s.position.set(...pos);
    s.scale.set(w, h, 1);
    g.add(s);
    return s;
  }
  chassis(deck, y);
  const rings: number[] = [],
    ticks: number[] = [],
    amber: number[] = [],
    stars: number[] = [],
    mist: number[] = [];
  for (let i = 0; i < 192; i++) {
    const a = (tau * i) / 192,
      r = i % 8 === 0 ? 2.09 : 2.27;
    const target = i % 8 === 0 ? amber : ticks;
    target.push(
      2.43 * sin(a),
      y + 0.014,
      2.43 * cos(a),
      r * sin(a),
      y + 0.014,
      r * cos(a),
    );
    if (i % 8 === 0) ring(amber, 0, y - 0.08, 0, 2.69, a, a + 0.075);
  }
  for (const r of [1.82, 1.91, 2.01, 2.49, 2.64, 3.06, 3.14, 3.6])
    ring(rings, 0, y + 0.01, 0, r);
  for (const r of [0.26, 0.33, 0.52, 0.91, 0.96, 1.1])
    ring(ticks, 0, y + 0.19, 0, r);
  for (let i = 0; i < 10; i++)
    ring(ticks, 0, y + 0.19, 0, 0.78, (i * tau) / 10, (i * tau) / 10 + 0.45);
  const anchors: Vector3[] = [];
  for (const sign of [-1, 1]) {
    const x = (sign * span) / 2;
    anchors.push(new Vector3(x, 0.14, 0));
    for (const r of [0.22, 0.39, 0.48]) ring(rings, x, y, 0, r);
    glow(deck, [x, y, 0], 1.18, 0.34, "#57d8ff", 0.72);
    glow(deck, [x, y + 0.68, 0], 0.16, 1.6, "#63e4fc", 0.38);
    rings.push(x, y, 0, x, 0.14, 0);
  }
  wire(deck, rings, "#69d9ff", 0.45);
  wire(deck, amber, "#ffac59", 0.98);
  const signal = wire(deck, ticks, "#59e6ff", 0.84);
  glow(deck, [0, y + 0.21, 0], 4.8, 1.06, "#0abaff", 0.74);
  glow(deck, [0, y + 0.23, 0], 2.2, 0.4, "#85faff", 1);
  glow(deck, [0, y + 0.25, 0], 1.18, 0.27, "#fff8de", 1);
  glow(deck, [0, -0.86, 0], 0.26, 2.65, "#67e6ff", 1);
  glow(deck, [0, -0.96, 0], 1.38, 2.22, "#189fff", 0.62);
  const rays: number[] = [];
  for (let i = 0; i < 92; i++) {
    const x = rand() - 0.5,
      z = rand() - 0.5;
    rays.push(
      x * 0.75,
      y + 0.22,
      z * 0.75,
      x * 2.8,
      -0.38 + rand() * 0.9,
      z * 2.8,
    );
  }
  wire(deck, rays, "#71edff", 0.125);
  const updateCortex = cortex(brain, invalidate);
  brain.position.y = 0.71;
  brain.rotation.y = -1.12;
  brain.rotation.x = 0.12;
  const light = glow(halo, [0, 0.95, 0], 7.8, 5.8, "#06aaff", 0.42);
  const core = glow(halo, [0, 0.98, 0], 5.2, 4.55, "#1bcaf7", 0.38);
  // A thin, translucent field around the cortex. Sample around the silhouette
  // and keep the points light enough for the measured signal to remain legible.
  const shell: number[] = [],
    arcs: number[] = [];
  const field = new Group();
  field.position.y = 0.68;
  halo.add(field);
  for (let i = 0; i < 4800; i++) {
    const a = rand() * tau,
      v = rand() * 2 - 1,
      h = Math.sqrt(1 - v * v);
    const r = 2.32 + rand() ** 3 * 0.12;
    shell.push(r * h * cos(a), r * v, r * h * sin(a));
  }
  const shellLight = dots(field, shell, 1, 0.22, "#89cfff");
  for (let i = 0; i < 3; i++) {
    const tilt = (i - 1) * 0.67;
    for (let j = 0; j < 256; j++) {
      if (i === 1 && j % 4 === 0) continue;
      for (const a of [(j * tau) / 256, ((j + 1) * tau) / 256]) {
        const r = i === 1 ? 2.35 : 2.55;
        arcs.push(r * cos(a), r * sin(a) * cos(tilt), r * sin(a) * sin(tilt));
      }
    }
  }
  wire(field, arcs, "#76cfff", 0.18);
  glow(halo, [0, y + 0.22, 0.3], 6, 0.07, "#c5ffff", 0.7);
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10;
    glow(
      deck,
      [2.7 * sin(a), y - 0.1, 2.7 * cos(a)],
      0.34,
      0.1,
      "#ff8b38",
      0.78,
    );
  }
  for (let i = 0; i < 1150; i++) {
    const a = rand() * tau,
      r = 1.6 + rand() ** 2 * 3.5;
    const p: XYZ = [r * sin(a), rand() * 5.25 - 1.8, r * cos(a) * 0.75];
    mist.push(...p);
    if (i % 64 === 0) {
      stars.push(...p);
      glow(cloud, p, 0.13, 0.13, i % 3 ? "#3ccfff" : "#ff994a", 0.84);
    }
  }
  dots(cloud, mist, 1, 0.46, "#78d6ff");
  dots(cloud, stars, 1.65, 0.91, "#d7f6ff");
  let density = 1,
    motion = 0;
  let w = 0,
    h = 0,
    dirty = true;
  const refresh = () => {
    dirty = true;
    invalidate();
  };
  const camera = orbit(canvas, 0, 0.26, refresh);
  canvas.addEventListener("webglcontextrestored", refresh);
  return {
    drawWaves: waves.render,
    reset: camera.reset,
    move: camera.move,
    draw(
      t: number,
      deviation: number,
      spread: number,
      paused: boolean,
      pulse: number,
    ) {
      if (!canvas.clientWidth) return;
      if (w !== canvas.clientWidth || h !== canvas.clientHeight) {
        w = canvas.clientWidth;
        h = canvas.clientHeight;
        renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
        renderer.setSize(w, h, false);
        dirty = true;
      }
      if (dirty) {
        const { yaw, elev, zoom } = camera;
        const full = Math.max(10.65, (6.75 * w) / h) / zoom;
        density = Math.min(2.8, w / full / 62);

        cam.left = -full / 2;
        cam.right = full / 2;
        cam.top = (full * h) / w / 2;
        cam.bottom = -cam.top;
        cam.position.set(
          sin(yaw) * cos(elev) * 16,
          -0.07 + sin(elev) * 16,
          cos(yaw) * cos(elev) * 16,
        );
        cam.lookAt(0, -0.07, 0);
        cam.updateProjectionMatrix();
        cam.updateMatrixWorld();
        anchors.forEach((a, i) => {
          const v = a.clone().project(cam);
          labels[i].style.left = (v.x + 1) * 50 + "%";
          labels[i].style.top = (1 - v.y) * 50 + "%";
        });
        waves.project(w, h, (x, y, z) => {
          const v = new Vector3(x, y + anchors[0].y, z).project(cam);
          return [((v.x + 1) * w) / 2, ((1 - v.y) * h) / 2];
        });
        dirty = false;
      }
      if (!paused) {
        motion = t;
        brain.rotation.y = -1.12 + sin(t * 0.00042) * 0.24;
        cloud.rotation.y = t * 0.000035;
      }
      cloud.scale.setScalar(1 + Math.min(spread, 10) * 0.018);
      const level = Math.min(1, Math.abs(deviation) / 6);
      const color = tint(deviation);
      shellLight.opacity = Math.min(0.34, 0.16 * density) + pulse * 0.1;
      field.scale.setScalar(1 + level * 0.035);
      updateCortex(color, level, pulse, motion, density);
      light.material.color.set(color);
      core.material.color.set(color);
      signal.color.set(color);
      light.material.opacity = 0.29 + 0.1 * level + 0.15 * pulse;
      core.material.opacity = 0.22 + 0.16 * level;
      brain.scale.setScalar(2.02 + 0.05 * level + 0.025 * pulse);
      renderer.render(scene, cam);
    },
  };
}
