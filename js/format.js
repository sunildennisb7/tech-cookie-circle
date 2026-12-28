import { tr, dateLocale } from './i18n.js';

const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => MAP[c]);

export function safeUrl(s) {
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch { return ''; }
}

export function youtubeId(link) {
  const url = safeUrl(link);
  if (!url) return '';
  const u = new URL(url);
  const host = u.hostname.replace(/^(www|m)\./, '');
  let id = '';
  if (host === 'youtu.be') id = u.pathname.slice(1);
  else if (host === 'youtube.com') id = u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/) || [])[1] || '';
  return /^[\w-]{11}$/.test(id) ? id : '';
}

const inline = (s) => s.split(/(`[^`\n]+`)/).map((part, i) => (i % 2
  ? `<code>${esc(part.slice(1, -1))}</code>`
  : part.split(/(https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)])/).map((t, j) => {
    const url = j % 2 ? safeUrl(t) : '';
    return url ? `<a href="${esc(url)}" target="_blank" rel="noopener nofollow ugc">${esc(t)}</a>` : esc(t);
  }).join(''))).join('');

// Plain text plus ```code blocks```, `inline code` and links. Everything is escaped.
export const rich = (s) => s.split(/```(?:[a-z]*\n)?([\s\S]*?)```/).map((part, i) => (i % 2
  ? `<pre><code>${esc(part.replace(/\n$/, ''))}</code></pre>`
  : part.trim() && `<p>${inline(part.trim())}</p>`)).join('');

export const plain = (s) => s.replace(/```(?:[a-z]*\n)?/g, ' ').replace(/`/g, '').replace(/\s+/g, ' ').trim();

export function ago(ms) {
  const m = Math.floor((Date.now() - ms) / 60000);
  if (m < 1) return tr('just now');
  if (m < 60) return tr('{n} min ago', { n: m });
  if (m < 1440) return tr('{n} h ago', { n: Math.floor(m / 60) });
  if (m < 10080) return tr('{n} d ago', { n: Math.floor(m / 1440) });
  return new Date(ms).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
}
