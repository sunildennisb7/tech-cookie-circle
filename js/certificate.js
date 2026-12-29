// Draws a certificate as a picture that can be saved or shared.
import { tr, dateLocale } from './i18n.js';

export async function certificate({ name, path, date }) {
  const W = 1600;
  const H = 1130;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  const title = 'Oxanium, "Anek Telugu", "Anek Devanagari", sans-serif';
  const words = [tr('Certificate of completion'), tr('This shows that'), name, tr('finished the learning path'), tr(path.title), tr('Learning certificate from a community. It is not an official qualification.')];
  await Promise.all([700, 500].map((w) => document.fonts.load(`${w} 60px ${title}`, words.join(' '))));
  c.fillStyle = '#09070f';
  c.fillRect(0, 0, W, H);
  const glow = c.createRadialGradient(W, 0, 0, W, 0, 1100);
  glow.addColorStop(0, '#4b22a8');
  glow.addColorStop(1, '#09070f00');
  c.fillStyle = glow;
  c.fillRect(0, 0, W, H);
  // Cubes scattered along the bottom, a different pattern for every name.
  let seed = [...name + path.id].reduce((n, ch) => (n * 31 + ch.codePointAt(0)) % 2147483647, 7);
  const next = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 90; i += 1) {
    const size = 8 + next() * 26;
    c.fillStyle = [path.color, '#7b4dff', '#ff5ccd', '#c9ff3b'][Math.floor(next() * 4)];
    c.globalAlpha = 0.25 + next() * 0.6;
    c.fillRect(next() * W, H - 60 - next() * next() * 260, size, size);
  }
  c.globalAlpha = 1;
  c.strokeStyle = path.color;
  c.lineWidth = 4;
  c.beginPath();
  [[50, 50], [W - 110, 50], [W - 50, 110], [W - 50, H - 50], [110, H - 50], [50, H - 110]].forEach(([x, y]) => c.lineTo(x, y));
  c.closePath();
  c.stroke();
  const line = (text, y, size, color, weight = 700) => {
    let s = size;
    do { c.font = `${weight} ${s}px ${title}`; s -= 2; } while (c.measureText(text).width > W - 260 && s > 18);
    c.fillStyle = color;
    c.fillText(text, 130, y);
  };
  line('Tech Cookie Circle', 170, 40, '#c9ff3b');
  line(words[0], 300, 84, '#f3f0ff');
  line(words[1], 400, 36, '#b3a9d0', 500);
  line(name, 500, 92, path.color);
  line(words[3], 590, 36, '#b3a9d0', 500);
  line(words[4], 670, 62, '#f3f0ff');
  line(new Date(`${date}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long', year: 'numeric' }), 750, 36, '#b3a9d0', 500);
  line(words[5], 812, 26, '#b3a9d0', 500);
  return new Promise((ok) => { canvas.toBlob(ok, 'image/png'); });
}
