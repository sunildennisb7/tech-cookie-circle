// The 3D centrepiece: about 1,500 small cubes that build a cookie, then rebuild
// themselves as a padlock and a terminal prompt. Tap it to change shape.
import * as T from '../vendor/three.js';

const BITES = [[9.5, 9.5, 5.4], [3.6, 12.6, 3], [12.8, 3, 2.6]];
const CHIPS = [[-6, 5], [1, 4], [6, -2], [-2, -2], [-8, -3], [2, -8]];
const MORE_CHIPS = [[-2, 9], [-5, -8], [7, -7], [-10, 2], [3, 0], [-3, 2]];
const HOLD = [9, 5, 5]; // seconds spent as cookie, padlock and prompt
const ease = (t) => 1 - (1 - t) ** 4;
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const clamp = (t) => Math.min(1, Math.max(0, t));
const noise = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };

function cookieShape() {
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
        if (!bitten) dough.push([x, y, z]);
        else if (n > 0.62) crumbs.push({ x, y, z, n, phase: noise(y, x + z) });
      }
    }
  }
  return { dough, crumbs };
}
function lockShape() {
  const cubes = [];
  for (let x = -8; x <= 8; x += 1) {
    for (let y = -11; y <= 2; y += 1) {
      if (Math.abs(x) === 8 && (y === -11 || y === 2)) continue;
      const hole = Math.hypot(x, y + 3) < 2.5 || (Math.abs(x) <= 1 && y < -3 && y > -9);
      for (let z = -2; z <= 2; z += 1) if (!hole) cubes.push([x, y, z]);
    }
  }
  for (let x = -7; x <= 7; x += 1) {
    for (let y = 3; y <= 12; y += 1) {
      const r = Math.hypot(x, Math.max(0, y - 5));
      if (r > 4.3 && r < 7.3) for (let z = -1; z <= 1; z += 1) cubes.push([x, y, z]);
    }
  }
  return cubes;
}
function promptShape() {
  const cubes = [];
  for (let y = -8; y <= 8; y += 1) {
    const tip = 8 - Math.abs(y);
    for (let i = 0; i < 5; i += 1) for (let z = -2; z <= 2; z += 1) cubes.push([-12 + tip + i, y, z]);
  }
  for (let x = 3; x <= 13; x += 1) for (let y = -8; y <= -5; y += 1) for (let z = -2; z <= 2; z += 1) cubes.push([x, y, z]);
  return cubes;
}

export function createCookie(holder, topics, { still = false } = {}) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  const canvas = renderer.domElement;
  holder.append(canvas);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(34, 1, 1, 200);
  const model = new T.Group();
  const rings = [new T.Group(), new T.Group()];
  scene.add(model, ...rings);
  scene.add(new T.HemisphereLight(0xf0e8ff, 0x2a1050, 1.15));
  const sun = new T.DirectionalLight(0xffffff, 1.45);
  sun.position.set(-8, 14, 22);
  const lime = new T.PointLight(0xc9ff3b, 260);
  lime.position.set(20, -14, 10);
  const pink = new T.PointLight(0xff5ccd, 700);
  pink.position.set(-22, 6, -4);
  scene.add(sun, lime, pink);

  const { dough, crumbs } = cookieShape();
  // Give every shape the same cube order (left to right) so changes sweep across.
  const shapes = [dough, lockShape(), promptShape()].map((s) => s.sort((a, b) => a[0] - b[0] || a[1] - b[1]));
  const count = Math.max(...shapes.map((s) => s.length));
  const cubes = Array.from({ length: count }, (_, i) => {
    const a = noise(i, 3) * Math.PI * 2;
    const far = 16 + noise(i, 7) * 22;
    return {
      n: noise(i, 5),
      from: [Math.cos(a) * far, Math.sin(a) * far, (noise(i, 11) - 0.5) * 50],
      // Spare cubes shrink to nothing inside the shape until they are needed.
      at: shapes.map((s) => {
        const [x, y, z] = s[Math.floor((i * s.length) / count)];
        const spare = i > 0 && Math.floor((i * s.length) / count) === Math.floor(((i - 1) * s.length) / count);
        return [x, y, z, spare ? 0 : 1];
      }),
    };
  });
  const chips = topics.flatMap((topic, i) => [CHIPS[i % CHIPS.length], MORE_CHIPS[i % MORE_CHIPS.length]].flatMap(([cx, cy]) => [[0, 0], [1, 0], [0, 1], [1, 1]].map(([dx, dy]) => {
    const r = Math.hypot(cx + dx, cy + dy);
    return { x: cx + dx, y: cy + dy, z: (r < 8.5 ? 3 : 2) + 0.1, r: Math.hypot(cx, cy), n: noise(cx + dx, cy + dy), topic: topic.id, color: topic.color, up: 0 };
  })));

  const cube = new T.BoxGeometry(0.9, 0.9, 0.9);
  const solid = new T.MeshStandardMaterial({ roughness: 0.62, metalness: 0.1 });
  const glow = new T.MeshBasicMaterial({ toneMapped: false });
  const color = new T.Color();
  const make = (material, n, paint) => {
    const mesh = new T.InstancedMesh(cube, material, n);
    for (let i = 0; i < n; i += 1) mesh.setColorAt(i, color.set(paint(i)));
    mesh.frustumCulled = false;
    return mesh;
  };
  const bodyMesh = make(solid, count, () => '#7b4dff');
  const chipMesh = make(glow, chips.length, (i) => chips[i].color);
  const crumbMesh = make(solid, crumbs.length, (i) => (i % 3 ? '#a06bff' : '#ff5ccd'));
  model.add(bodyMesh, chipMesh, crumbMesh);
  const RING = 72;
  const ringMeshes = rings.map((ring, k) => {
    const mesh = make(glow, RING, (i) => (i % 9 === 0 ? (k ? '#ff5ccd' : '#c9ff3b') : (k ? '#5b3fb0' : '#a78bff')));
    ring.add(mesh);
    ring.rotation.set(1.18, k ? -0.5 : 0.32, 0);
    return mesh;
  });

  const violet = new T.Color('#6a35ff');
  const magenta = new T.Color('#ff4fc3');
  const o = new T.Object3D();
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let lit = null;
  let time = 0;
  let from = 0;
  let to = 0;
  let changed = 0; // when the current change of shape began
  const MORPH = 1.9;
  const morphTo = (shape) => {
    if (shape === to) return;
    from = to;
    to = shape;
    changed = time;
  };

  function draw() {
    if (!still) {
      if (lit) { if (time - changed > MORPH) morphTo(0); } else if (time - changed > HOLD[to] + (from === to ? 3 : MORPH)) morphTo((to + 1) % shapes.length);
    }
    let cookieness = to === 0 ? 1 : 0;
    const shades = bodyMesh.instanceColor.array;
    for (let i = 0; i < count; i += 1) {
      const c = cubes[i];
      const a = c.at[from];
      const b = c.at[to];
      const sweep = (i / count) * 0.55 + c.n * 0.15;
      const m = from === to ? 1 : smooth(clamp((time - changed - sweep) / (MORPH - 0.75)));
      const p = still ? 1 : ease(clamp((time - sweep * 1.6) / 1.4));
      const loose = Math.sin(m * Math.PI); // how far out of formation, mid-change
      const x = a[0] + (b[0] - a[0]) * m;
      const y = a[1] + (b[1] - a[1]) * m;
      const z = a[2] + (b[2] - a[2]) * m;
      const wave = still ? 0 : Math.sin(Math.hypot(x, y) * 0.55 - time * 1.9) * 0.22;
      const swirl = loose * (2 + c.n * 6);
      const turn = time * 2 + c.n * 6.28;
      o.position.set(
        c.from[0] + (x + Math.cos(turn) * swirl - c.from[0]) * p,
        c.from[1] + (y + Math.sin(turn) * swirl - c.from[1]) * p,
        c.from[2] + (z + wave + loose * (c.n * 14 - 3) - c.from[2]) * p,
      );
      const spin = (1 - p) * 4 + (m < 1 ? smooth(m) * Math.PI : 0);
      o.rotation.set(spin, spin, 0);
      o.scale.setScalar(Math.max(0.001, (a[3] + (b[3] - a[3]) * m) * (0.2 + 0.8 * p) * (1 - loose * 0.35)));
      o.updateMatrix();
      bodyMesh.setMatrixAt(i, o.matrix);
      // Colour slides across the shape like light on foil.
      const t = 0.5 + 0.5 * Math.sin(x * 0.17 + y * 0.13 - time * 0.9);
      const lift = 0.72 + c.n * 0.28 + loose * 0.8;
      shades[i * 3] = (violet.r + (magenta.r - violet.r) * t) * lift;
      shades[i * 3 + 1] = (violet.g + (magenta.g - violet.g) * t) * lift;
      shades[i * 3 + 2] = (violet.b + (magenta.b - violet.b) * t) * lift;
    }
    bodyMesh.instanceColor.needsUpdate = true;

    if (from !== to) {
      const m = clamp((time - changed) / MORPH);
      cookieness = to === 0 ? clamp((m - 0.75) * 4) : from === 0 ? clamp(1 - m * 5) : 0;
    }
    const shown = still ? 1 : clamp((time - 1.4) / 0.8) * cookieness;
    chips.forEach((c, i) => {
      c.up += ((lit === c.topic ? 1 : 0) - c.up) * 0.14;
      const wave = still ? 0 : Math.sin(c.r * 0.55 - time * 1.9) * 0.22;
      o.position.set(c.x, c.y, c.z + wave + c.up * 2.8 + (1 - shown) * 9);
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(Math.max(0.001, shown * (lit && lit !== c.topic ? 0.7 : 1)));
      o.updateMatrix();
      chipMesh.setMatrixAt(i, o.matrix);
    });
    crumbs.forEach((c, i) => {
      // Crumbs drift out of the bite and shrink away, then start again.
      const t = still ? c.phase : (c.phase + time * 0.085) % 1;
      o.position.set(c.x + t * 7 + Math.sin(time + c.n * 9) * 0.3, c.y + t * 6, c.z + (c.n - 0.8) * 16 * t);
      o.rotation.set(t * 5, t * 4, 0);
      o.scale.setScalar(Math.max(0.001, (1 - t) * 0.72 * shown));
      o.updateMatrix();
      crumbMesh.setMatrixAt(i, o.matrix);
    });
    const ringShown = still ? 1 : clamp((time - 1.2) / 0.8);
    ringMeshes.forEach((mesh, k) => {
      for (let i = 0; i < RING; i += 1) {
        const a = (i / RING) * Math.PI * 2 + time * (k ? -0.22 : 0.16);
        const r = (k ? 15.4 : 17) * (0.4 + 0.6 * ease(ringShown));
        o.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
        o.rotation.set(0, 0, a);
        o.scale.setScalar(Math.max(0.001, (i % 9 === 0 ? 0.62 : 0.22) * ringShown));
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      }
    });
    [bodyMesh, chipMesh, crumbMesh, ...ringMeshes].forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    pointer.sx += (pointer.x - pointer.sx) * 0.06;
    pointer.sy += (pointer.y - pointer.sy) * 0.06;
    model.rotation.set(-0.3 + pointer.sy * 0.4, -0.36 + Math.sin(time * 0.45) * 0.3 + pointer.sx * 0.6, 0.04);
    renderer.render(scene, camera);
  }

  let sharp = Math.min(devicePixelRatio, 1.75);
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = holder;
    if (!w || !h) return;
    renderer.setPixelRatio(sharp);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = Math.max(54, 62 / camera.aspect);
    camera.updateProjectionMatrix();
    if (still) draw();
  };
  new ResizeObserver(resize).observe(holder);
  resize();

  // Only animate while it can be seen, and draw less finely on slow devices.
  let frame = 0;
  let last = 0;
  let visible = false;
  let slow = 0;
  const loop = (now) => {
    const dt = (now - last) / 1000;
    last = now;
    slow = dt > 0.034 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40 && sharp > 1) { sharp = 1; slow = 0; resize(); }
    time += Math.min(0.05, dt);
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
    canvas.addEventListener('click', () => { if (time > 2 && (from === to || time - changed > MORPH)) morphTo((to + 1) % shapes.length); });
  }
  return { highlight(topic) { lit = topic; } };
}
