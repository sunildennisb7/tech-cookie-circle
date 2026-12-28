import TEXT from './translations.js';

export const LANGUAGES = [
  { id: 'en', name: 'English' },
  { id: 'te-Latn', name: 'Tinglish' },
  { id: 'te', name: 'తెలుగు' },
  { id: 'hi', name: 'हिन्दी' },
];
const KEY = 'tcc-language';
const known = (id) => LANGUAGES.some((l) => l.id === id);

function choose() {
  try { const saved = localStorage.getItem(KEY); if (known(saved)) return saved; } catch { /* storage is off */ }
  // First visit: follow the phone or browser language.
  for (const tag of navigator.languages || []) {
    const base = tag.toLowerCase().split('-')[0];
    if (known(base)) return base;
  }
  return 'en';
}
export let language = choose();
export function setLanguage(id) {
  if (!known(id)) return;
  language = id;
  try { localStorage.setItem(KEY, id); } catch { /* storage is off: lasts until reload */ }
}

// tr('{n} answers', { n: 3 }) gives the text in the chosen language.
export function tr(english, values = {}) {
  const column = LANGUAGES.findIndex((l) => l.id === language) - 1;
  const text = TEXT[english]?.[column] || english;
  return text.replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all));
}
export const dateLocale = () => ({ te: 'te-IN', hi: 'hi-IN', 'te-Latn': 'en-IN' })[language];
