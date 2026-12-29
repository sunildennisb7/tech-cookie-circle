// Turns an article's simple marks (**bold**, ## heading, - list ...) into HTML.
// Everything is escaped, so an article can never run code on a reader's device.
import { esc, safeUrl, youtubeId } from './format.js';

const out = (url, html) => `<a href="${esc(url)}" target="_blank" rel="noopener">${html}</a>`;
const PIECES = /(`[^`\n]+`)|!\[([^\]\n]*)\]\(([^)\s]+)\)|\[([^\]\n]+)\]\(([^)\s]+)\)|\*\*([^*\n]+(?:\*[^*\n]+\*[^*\n]*)*)\*\*|\*([^*\s][^*\n]*)\*|(https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)])/g;
function inline(s) {
  let html = '';
  let last = 0;
  for (const m of s.matchAll(PIECES)) {
    html += esc(s.slice(last, m.index));
    last = m.index + m[0].length;
    const [all, code, alt, src, label, href, bold, italic, bare] = m;
    if (code) html += `<code>${esc(code.slice(1, -1))}</code>`;
    else if (src) html += safeUrl(src).startsWith('https:') ? `<img src="${esc(safeUrl(src))}" alt="${esc(alt)}" loading="lazy" referrerpolicy="no-referrer">` : esc(all);
    else if (href) html += safeUrl(href) ? out(safeUrl(href), esc(label)) : esc(all);
    else if (bold) html += `<strong>${inline(bold)}</strong>`;
    else if (italic) html += `<em>${inline(italic)}</em>`;
    else html += out(safeUrl(bare), esc(bare));
  }
  return html + esc(s.slice(last));
}

export function markdown(source) {
  const lines = source.replace(/\r/g, '').split('\n');
  const html = [];
  const take = (test) => { const got = []; while (lines.length && test(lines[0])) got.push(lines.shift()); return got; };
  while (lines.length) {
    const line = lines[0];
    const heading = line.match(/^(#{1,3})\s+(.+)/);
    const video = /^\s*https?:\S+\s*$/.test(line) && youtubeId(line.trim());
    if (!line.trim()) lines.shift();
    else if (line.startsWith('```')) {
      lines.shift();
      const code = take((l) => !l.startsWith('```'));
      lines.shift();
      html.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`);
    } else if (heading) {
      lines.shift();
      const level = Math.max(2, heading[1].length);
      html.push(`<h${level}>${inline(heading[2])}</h${level}>`);
    } else if (/^(-{3,}|\*{3,})\s*$/.test(line)) { lines.shift(); html.push('<hr>'); } else if (video) {
      lines.shift();
      html.push(`<iframe src="https://www.youtube-nocookie.com/embed/${video}" title="YouTube" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen"></iframe>`);
    } else if (/^\s*[-*]\s+/.test(line)) html.push(`<ul>${take((l) => /^\s*[-*]\s+/.test(l)).map((l) => `<li>${inline(l.replace(/^\s*[-*]\s+/, ''))}</li>`).join('')}</ul>`);
    else if (/^\s*\d+[.)]\s+/.test(line)) html.push(`<ol start="${parseInt(line, 10)}">${take((l) => /^\s*\d+[.)]\s+/.test(l)).map((l) => `<li>${inline(l.replace(/^\s*\d+[.)]\s+/, ''))}</li>`).join('')}</ol>`);
    else if (line.startsWith('>')) html.push(`<blockquote>${inline(take((l) => l.startsWith('>')).map((l) => l.replace(/^>\s?/, '')).join('\n'))}</blockquote>`);
    else {
      const first = lines.shift();
      html.push(`<p>${inline([first, ...take((l) => l.trim() && !/^(#{1,3}\s|```|>|\s*[-*]\s+|\s*\d+[.)]\s+|https?:\S+\s*$)/.test(l))].join('\n'))}</p>`);
    }
  }
  return html.join('\n');
}
export const minutes = (body) => Math.max(1, Math.round(body.split(/\s+/).length / 200));
