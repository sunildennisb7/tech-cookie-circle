// The 3D cookie: about 1,500 small cubes that assemble into a cookie. Its chips
// glow in the topic colours, and tapping it bursts it apart.
import * as T from '../vendor/three.js';

const BITES = [[9.5, 9.5, 5.4], [3.6, 12.6, 3], [12.8, 3, 2.6]];
const CHIPS = [[-6, 5], [1, 4], [6, -2], [-2, -2], [-8, -3], [2, -8]];
const MORE_CHIPS = [[-2, 9], [-5, -8], [7, -7], [-10, 2], [3, 0], [-3, 2]];
const ease = (t) => 1 - (1 - t) ** 4;
const noise = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };

export function createCookie(holder, topics, { still = false } = {}) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  const canvas = renderer.domElement;
  holder.append(canvas);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(34, 1, 1, 200);
  const cookie = new T.Group();
  const ring = new T.Group();
  scene.add(cookie, ring);
  scene.add(new T.HemisphereLight(0xdfe6ff, 0x241436, 0.9));
  const sun = new T.DirectionalLight(0xfff0dc, 2.1);
  sun.position.set(-8, 14, 22);
  const rim = new T.PointLight(0x7f9dff, 1100);
  rim.position.set(20, -12, 8);
  const back = new T.PointLight(0xff5fa8, 1300);
  back.position.set(-22, 6, -8);
  scene.add(sun, rim, back);

  // Work out where every cube belongs.
  const dough = [];
  const crumbs = [];
  for (let x = -12; x <= 12; x += 1) {
    for (let y = -12; y <= 12; y += 1) {
      const r = Math.hypot(x, y);
      if (r > 12.3) continue;
      const bitten = BITES.some(([bx, by, br]) => Math.hypot(x - bx, y - by) < br);
      const depth = r < 8.5 ? 2 : r < 11 ? 1 : 0;
      for (let z = -depth; z <= depth; z += 1) {
        const n = noise(x + z * 9, y - z * 5);
        if (!bitten) dough.push({ x, y, z, r, n });
        else if (n > 0.62) crumbs.push({ x, y, z, n, phase: noise(y, x + z) });
      }
    }
  }
  const chips = [];
  topics.forEach((topic, i) => {
    [CHIPS[i % CHIPS.length], MORE_CHIPS[i % MORE_CHIPS.length]].forEach(([cx, cy]) => {
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([dx, dy]) => {
        const x = cx + dx;
        const y = cy + dy;
        chips.push({ x, y, z: (Math.hypot(x, y) < 8.5 ? 3 : 2) + 0.05, r: Math.hypot(cx, cy), n: noise(cx, cy), topic: topic.id, color: topic.color });
      });
    });
  });
  // Where each cube comes from when assembling, and flies to when it bursts.
  [...dough, ...chips].forEach((c, i) => {
    const a = noise(i, 3) * Math.PI * 2;
    const far = 16 + noise(i, 7) * 22;
    c.from = [Math.cos(a) * far, Math.sin(a) * far, (noise(i, 11) - 0.5) * 50];
    c.out = [c.x * 0.55 + (noise(i, 2) - 0.5) * 7, c.y * 0.55 + (noise(i, 4) - 0.5) * 7, 4 + noise(i, 6) * 13];
  });

  const cube = new T.BoxGeometry(0.9, 0.9, 0.9);
  const solid = new T.MeshStandardMaterial({ roughness: 0.42, metalness: 0.25 });
  const glow = new T.MeshBasicMaterial({ toneMapped: false });
  const color = new T.Color();
  const doughMesh = new T.InstancedMesh(cube, solid, dough.length);
  dough.forEach((c, i) => doughMesh.setColorAt(i, color.setHSL(0.068 + c.n * 0.018, 0.78, (c.r > 10.6 ? 0.2 : 0.33) + c.n * 0.09)));
  const chipMesh = new T.InstancedMesh(cube, glow, chips.length);
  chips.forEach((c, i) => chipMesh.setColorAt(i, color.set(c.color)));
  const crumbMesh = new T.InstancedMesh(cube, solid, crumbs.length);
  crumbs.forEach((c, i) => crumbMesh.setColorAt(i, color.setHSL(0.08, 0.85, 0.38 + c.n * 0.12)));
  const RING = 72;
  const ringMesh = new T.InstancedMesh(cube, glow, RING);
  for (let i = 0; i < RING; i += 1) ringMesh.setColorAt(i, color.set(i % 9 === 0 ? '#ffb938' : '#1fb6d8'));
  [doughMesh, chipMesh, crumbMesh, ringMesh].forEach((m) => { m.frustumCulled = false; });
  cookie.add(doughMesh, chipMesh, crumbMesh);
  ring.add(ringMesh);
  ring.rotation.set(1.18, 0.32, 0);

  const o = new T.Object3D();
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let lit = null;
  let burstAt = -9;
  let time = 0;

  const place = (c, i, mesh, lift, scale) => {
    // 0 = scattered, 1 = in place. Cubes near the centre arrive first.
    const p = still ? 1 : ease(Math.min(1, Math.max(0, (time - c.r * 0.05 - c.n * 0.35) / 1.3)));
    const b = time - burstAt;
    const k = b < 0 || b > 1.9 ? 0 : b < 0.28 ? ease(b / 0.28) : 1 - ease((b - 0.28) / 1.62);
    const wave = still ? 0 : Math.sin(c.r * 0.55 - time * 1.7) * 0.22;
    const [fx, fy, fz] = c.from;
    o.position.set(
      fx + (c.x - fx) * p + c.out[0] * k,
      fy + (c.y - fy) * p + c.out[1] * k,
      fz + (c.z + wave + lift - fz) * p + c.out[2] * k,
    );
    const spin = (1 - p) * 4 + k * 3 * (c.n + 0.4);
    o.rotation.set(spin, spin * 0.7, 0);
    o.scale.setScalar((0.2 + p * 0.8) * scale);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  };

  function draw() {
    dough.forEach((c, i) => place(c, i, doughMesh, 0, 1));
    chips.forEach((c, i) => {
      c.up = (c.up || 0) + ((lit === c.topic ? 1 : 0) - (c.up || 0)) * 0.14;
      place(c, i, chipMesh, c.up * 2.6, lit && lit !== c.topic ? 0.72 : 1);
    });
    const shown = still ? 1 : Math.min(1, Math.max(0, (time - 1.4) / 0.8));
    crumbs.forEach((c, i) => {
      // Crumbs drift out of the bite and shrink away, then start again.
      const t = still ? c.phase : (c.phase + time * 0.085) % 1;
      o.position.set(c.x + t * 7 + Math.sin(time + c.n * 9) * 0.3, c.y + t * 6, c.z + (c.n - 0.8) * 16 * t);
      o.rotation.set(t * 5, t * 4, 0);
      o.scale.setScalar(Math.max(0.001, (1 - t) * 0.72 * shown));
      o.updateMatrix();
      crumbMesh.setMatrixAt(i, o.matrix);
    });
    for (let i = 0; i < RING; i += 1) {
      const a = (i / RING) * Math.PI * 2 + time * 0.16;
      o.position.set(Math.cos(a) * 17, Math.sin(a) * 17, 0);
      o.rotation.set(0, 0, a);
      o.scale.setScalar((i % 9 === 0 ? 0.62 : 0.24) * shown);
      o.updateMatrix();
      ringMesh.setMatrixAt(i, o.matrix);
    }
    [doughMesh, chipMesh, crumbMesh, ringMesh].forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    pointer.sx += (pointer.x - pointer.sx) * 0.06;
    pointer.sy += (pointer.y - pointer.sy) * 0.06;
    cookie.rotation.set(-0.36 + pointer.sy * 0.4, -0.42 + Math.sin(time * 0.45) * 0.28 + pointer.sx * 0.6, 0.04);
    renderer.render(scene, camera);
  }

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = holder;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = Math.max(54, 62 / camera.aspect);
    camera.updateProjectionMatrix();
    if (still) draw();
  };
  new ResizeObserver(resize).observe(holder);
  resize();

  // Only animate while it can be seen, to save battery.
  let frame = 0;
  let last = 0;
  let visible = false;
  const loop = (now) => {
    time += Math.min(0.05, (now - last) / 1000);
    last = now;
    draw();
    frame = requestAnimationFrame(loop);
  };
  const update = () => {
    cancelAnimationFrame(frame);
    if (still || !visible || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }).observe(holder);
  document.addEventListener('visibilitychange', update);
  if (!still) {
    addEventListener('pointermove', (e) => {
      pointer.x = (e.clientX / innerWidth) * 2 - 1;
      pointer.y = (e.clientY / innerHeight) * 2 - 1;
    }, { passive: true });
    canvas.addEventListener('click', () => { if (time - burstAt > 1.9 && time > 2) burstAt = time; });
  }
  return { highlight(topic) { lit = topic; } };
}
