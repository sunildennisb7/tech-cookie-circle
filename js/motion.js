// The app's shared movement: the space behind every page, headings that decode
// themselves, cube bursts and entrances. All of it stays still for people who
// have asked their device for reduced motion.
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = 'cubic-bezier(.16, 1, .3, 1)';
const COLORS = ['#c9ff3b', '#a78bff', '#ff5ccd', '#f3f0ff', '#a78bff'];

/* ---------- space: cubes drifting past, which jump to warp between pages ---------- */

let boost = 0;
export function warp(power = 1) { boost = Math.max(boost, power); }

export function startSpace(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let w = 0;
  let h = 0;
  const count = innerWidth < 720 ? 60 : 130;
  const place = (s) => Object.assign(s, { x: (Math.random() - 0.5) * 2.4, y: (Math.random() - 0.5) * 2.4 });
  const stars = Array.from({ length: count }, (_, i) => place({ z: Math.random() * 0.95 + 0.05, c: COLORS[i % COLORS.length] }));
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let scroll = scrollY;
  let last = 0;
  let frame = 0;

  const draw = (dt) => {
    ctx.clearRect(0, 0, w, h);
    boost = Math.max(0, boost - dt * 1.5);
    pointer.sx += (pointer.x - pointer.sx) * 0.05;
    pointer.sy += (pointer.y - pointer.sy) * 0.05;
    const moved = Math.min(0.03, Math.abs(scrollY - scroll) / 9000);
    scroll = scrollY;
    const step = dt * 0.035 + moved + boost * boost * dt * 1.6;
    const cx = w / 2 - pointer.sx * 40;
    const cy = h / 2 - pointer.sy * 40;
    const size = Math.max(w, h) * 0.42;
    for (const s of stars) {
      const before = s.z;
      s.z -= step;
      if (s.z < 0.05) { place(s); s.z = 1; continue; }
      const x = cx + (s.x / s.z) * size;
      const y = cy + (s.y / s.z) * size;
      if (x < -60 || x > w + 60 || y < -60 || y > h + 60) { place(s); s.z = 1; continue; }
      const near = 1 - s.z;
      ctx.globalAlpha = Math.min(1, near * 1.3) * (0.75 + boost * 0.25);
      if (boost > 0.04) {
        const tail = before + step * 3;
        ctx.strokeStyle = s.c;
        ctx.lineWidth = 1 + near * 2.4;
        ctx.beginPath();
        ctx.moveTo(cx + (s.x / tail) * size, cy + (s.y / tail) * size);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else {
        const side = 1.4 + near * near * 7;
        ctx.fillStyle = s.c;
        ctx.fillRect(x - side / 2, y - side / 2, side, side);
      }
    }
    ctx.globalAlpha = 1;
  };
  const resize = () => { w = canvas.width = innerWidth; h = canvas.height = innerHeight; if (calm) draw(0); };
  addEventListener('resize', resize);
  resize();
  if (calm) return;
  addEventListener('pointermove', (e) => { pointer.x = (e.clientX / w) * 2 - 1; pointer.y = (e.clientY / h) * 2 - 1; }, { passive: true });
  const loop = (now) => { draw(Math.min(0.05, (now - last) / 1000)); last = now; frame = requestAnimationFrame(loop); };
  const run = () => { cancelAnimationFrame(frame); if (!document.hidden) { last = performance.now(); frame = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', run);
  run();
}

/* ---------- headings ---------- */

// English letters flicker through symbols before settling. Telugu and Hindi letters
// join together, so those headings fly in word by word instead.
const GLYPHS = '01<>/\\[]{}#$%&*+=?XZ';
export function decode(el) {
  if (calm || !el || el.dataset.decoding) return;
  const text = el.textContent;
  if (!text.trim() || text.length > 110) return;
  const latin = !/[^\u0000-\u024F\u2000-\u206F]/.test(text);
  const original = [...el.childNodes].map((n) => n.cloneNode(true));
  const parts = [];
  const nodes = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const box = document.createDocumentFragment();
    for (const word of node.data.split(/(\s+)/)) {
      if (!word.trim()) { box.append(word); continue; }
      const w = document.createElement('span');
      w.className = 'word';
      if (latin) {
        for (const ch of word) {
          const s = document.createElement('span');
          s.className = 'glyph';
          s.textContent = ch;
          w.append(s);
          parts.push(s);
        }
      } else { w.textContent = word; parts.push(w); }
      box.append(w);
    }
    node.replaceWith(box);
  }
  el.dataset.decoding = '1';
  const gap = latin ? Math.min(26, 700 / parts.length) : 90;
  parts.forEach((s, i) => s.animate(
    [{ opacity: 0, transform: 'perspective(400px) rotateX(-90deg) translateY(.5em)' }, { opacity: 1, transform: 'none' }],
    { duration: latin ? 380 : 700, delay: i * gap, easing: EASE, fill: 'backwards' },
  ));
  const started = performance.now();
  const total = parts.length * gap + 520;
  const tick = (now) => {
    const t = now - started;
    if (t >= total || !el.isConnected) {
      // Put the plain heading back, so it is simple text again.
      el.replaceChildren(...original);
      delete el.dataset.decoding;
      return;
    }
    if (latin) {
      parts.forEach((s, i) => {
        const age = t - i * gap;
        if (age > 0 && age < 380) s.dataset.g = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        else delete s.dataset.g;
      });
    }
    setTimeout(() => requestAnimationFrame(tick), 40);
  };
  requestAnimationFrame(tick);
}

/* ---------- entrances and bursts ---------- */

// A new page swings in from deep inside the screen.
export function arrive(el) {
  if (calm) return;
  el.animate([
    { opacity: 0, transform: 'perspective(1100px) translateZ(-260px) rotateX(9deg)' },
    { opacity: 1, transform: 'perspective(1100px) translateZ(0) rotateX(0)' },
  ], { duration: 620, easing: EASE });
}

const fly = (className, x, y, frames, options) => {
  const s = document.createElement('i');
  s.className = className;
  s.style.left = `${x}px`;
  s.style.top = `${y}px`;
  document.body.append(s);
  s.animate(frames, options).onfinish = () => s.remove();
};

export function burst(el, count = 22) {
  if (calm || !el?.isConnected) return;
  const b = el.getBoundingClientRect();
  const x = b.left + b.width / 2;
  const y = b.top + b.height / 2;
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const d = 50 + Math.random() * 90;
    const dx = Math.cos(a) * d;
    const dy = Math.sin(a) * d;
    fly(`spark s${i % 3}`, x, y, [
      { transform: 'translate(-50%, -50%) rotate3d(1, 1, 0, 0deg)', opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) rotate3d(1, 1, 0, 360deg) scale(.8)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx * 1.15}px, ${dy + 70}px) rotate3d(1, 1, 0, 640deg) scale(.1)`, opacity: 0 },
    ], { duration: 800 + Math.random() * 300, easing: 'cubic-bezier(.1, .7, .4, 1)' });
  }
}

// A square ring opens out from wherever a button is pressed.
export function pulse(x, y) {
  if (calm) return;
  fly('pulse', x, y, [
    { transform: 'translate(-50%, -50%) rotate(45deg) scale(.1)', opacity: 0.9 },
    { transform: 'translate(-50%, -50%) rotate(135deg) scale(1)', opacity: 0 },
  ], { duration: 560, easing: EASE });
}

export function slideIn(el) {
  if (calm) return;
  el.animate([
    { opacity: 0, translate: '0 40px', clipPath: 'inset(0 50% 0 50%)' },
    { opacity: 1, translate: '0 0', clipPath: 'inset(0 0 0 0)' },
  ], { duration: 480, easing: EASE });
}
