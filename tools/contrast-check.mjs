// Contrast checker for Agora's semantic text pairs, in both themes.
// Comment ça marche : on lit les couleurs OKLCH de css/tokens.css, on les convertit en
// sRGB, puis on calcule le rapport de contraste WCAG (luminance relative). Chaque paire
// texte/fond doit atteindre 4,5:1 ; le script sort en erreur sinon.
// Run: node tools/contrast-check.mjs
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../css/tokens.css', import.meta.url), 'utf8');
const prim = Object.fromEntries(
  [...css.matchAll(/--([a-z0-9-]+):\s*oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+)\)/g)].map((m) => [m[1], [m[2] / 100, +m[3], +m[4]]]),
);

function block(selector) {
  const start = css.indexOf(selector);
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
  return Object.fromEntries([...body.matchAll(/--(color-[a-z-]+):\s*var\(--([a-z0-9-]+)\)/g)].map((m) => [m[1], m[2]]));
}
const light = block(':root {');
const dark = block(':root[data-theme="dark"]');

function oklchToLin([L, C, h]) {
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.min(1, Math.max(0, v)));
}
const lum = (c) => {
  const [r, g, b] = oklchToLin(c);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const PAIRS = [
  ['text', 'bg'], ['text', 'surface'], ['text', 'surface-sunken'],
  ['text-muted', 'bg'], ['text-muted', 'surface'], ['text-muted', 'surface-sunken'],
  ['accent', 'bg'], ['accent', 'surface'], ['on-accent', 'accent'],
  ['pro', 'bg'], ['pro', 'surface'], ['con', 'bg'], ['con', 'surface'],
  ['ai', 'surface'], ['ai', 'ai-soft'], ['text', 'ai-soft'], ['text', 'pro-soft'], ['text', 'con-soft'],
  ['danger', 'bg'], ['danger', 'surface'], ['success', 'surface'],
];

let failed = 0;
for (const [name, theme] of [['clair', light], ['sombre', { ...light, ...dark }]]) {
  console.log(`\nThème ${name}`);
  for (const [fg, bg] of PAIRS) {
    const r = ratio(prim[theme[`color-${fg}`]], prim[theme[`color-${bg}`]]);
    const ok = r >= 4.5;
    if (!ok) failed += 1;
    console.log(`${ok ? '✓' : '✗'} ${fg.padEnd(14)} sur ${bg.padEnd(15)} ${r.toFixed(2)}:1`);
  }
}
console.log(failed ? `\n${failed} paire(s) sous 4,5:1` : '\nToutes les paires atteignent 4,5:1');
process.exit(failed ? 1 : 0);
