/*
 * Comment ça marche : les pages contiennent déjà les motions en HTML (version sans JS).
 * Ce module télécharge data/motions.json avec fetch() puis reconstruit la liste des
 * cartes (page Motions) ou remplit la fiche de détail selon le paramètre ?id= de
 * l'URL (page Détail). Si le fetch échoue, le HTML statique reste affiché.
 */
const DATA_URL = 'data/motions.json';
let cache;

export async function getData() {
  if (!cache) {
    cache = fetch(DATA_URL).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    });
  }
  return cache;
}

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const icon = (name, cls = 'u-icon') =>
  `<svg class="${cls}" aria-hidden="true" focusable="false"><use href="#i-${name}"></use></svg>`;

export function proPercent(motion, extra = { pro: 0, con: 0 }) {
  const pro = motion.votes.pro + extra.pro;
  const total = pro + motion.votes.con + extra.con;
  return total ? Math.round((100 * pro) / total) : 50;
}

export function meterHTML(motion, extra) {
  const p = proPercent(motion, extra);
  return `<div class="c-meter" data-meter><div class="c-meter__bar" role="img" aria-label="Pour ${p} %, Contre ${100 - p} %">
<span class="c-meter__fill" style="--pro: ${p}%"></span></div>
<div class="c-meter__labels" aria-hidden="true">
<span class="c-meter__label c-meter__label--pro">${icon('pro')} Pour ${p} %</span>
<span class="c-meter__label c-meter__label--con">${icon('con')} Contre ${100 - p} %</span></div></div>`;
}

function statusBadge(motion) {
  return motion.status === 'ouvert'
    ? `<span class="c-badge c-badge--open">${icon('chat')} Ouvert</span>`
    : `<span class="c-badge c-badge--closed">${icon('lock')} Clos</span>`;
}

function pictureHTML(name, sizes) {
  const set = (ext) => [480, 800, 1200].map((w) => `assets/img/${name}-${w}.${ext} ${w}w`).join(', ');
  return `<picture><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}">
<source type="image/webp" srcset="${set('webp')}" sizes="${sizes}">
<img src="assets/img/${name}-800.jpg" srcset="${set('jpg')}" sizes="${sizes}" width="1200" height="750" alt="" loading="lazy" decoding="async"></picture>`;
}

export function cardHTML(motion, themes) {
  const args = motion.pro.length + motion.con.length;
  return `<li class="c-motion-card-wrap" data-theme-key="${motion.theme}" data-status="${motion.status}" data-title="${esc(motion.title.toLowerCase())}">
<article class="c-motion-card">
${pictureHTML(`motion-${motion.id}`, '(width >= 64rem) 22rem, (width >= 40rem) 50vw, 100vw')}
<div class="c-motion-card__body">
<div class="c-motion-card__meta"><span class="c-badge">${esc(themes[motion.theme])}</span>${statusBadge(motion)}</div>
<h2 class="c-motion-card__title"><a href="debat.html?id=${motion.id}" style="view-transition-name: motion-${motion.id}">${esc(motion.title)}</a></h2>
${meterHTML(motion)}
<p class="c-motion-card__count">${icon('users')} ${args} arguments · ${motion.votes.pro + motion.votes.con} votes</p>
</div></article></li>`;
}

/** Motions page: rebuild the card grid from JSON. */
export async function renderList() {
  const list = document.querySelector('[data-motion-list]');
  if (!list) return;
  try {
    const { motions, themes } = await getData();
    list.innerHTML = motions.map((m) => cardHTML(m, themes)).join('');
  } catch {
    /* Static cards stay in place. */
  }
}

function argumentHTML(arg, side) {
  return `<li class="c-argument c-argument--${side}" data-argument-id="${arg.id}">
<p class="c-argument__text">${esc(arg.text)}</p>
<div class="c-argument__footer"><span class="c-argument__author">${esc(arg.author)}</span>
<span>${icon('thumb')} ${arg.votes} votes</span></div></li>`;
}

/** Detail page: fill the static template with the motion from ?id=. Returns the motion. */
export async function renderDetail() {
  const root = document.querySelector('[data-detail]');
  if (!root) return null;
  const id = new URLSearchParams(location.search).get('id');
  let data;
  try {
    data = await getData();
  } catch {
    return null;
  }
  const motion = data.motions.find((m) => m.id === id) ?? data.motions.find((m) => m.id === root.dataset.detailId);
  if (!motion) return null;
  const $ = (sel) => root.querySelector(sel);

  root.dataset.detailId = motion.id;
  document.title = `${motion.title} · Agora`;
  $('[data-crumb]').textContent = motion.title;
  const h1 = $('[data-detail-title]');
  h1.textContent = motion.title;
  h1.style.viewTransitionName = `motion-${motion.id}`;
  $('[data-detail-meta]').innerHTML = `<span class="c-badge">${esc(data.themes[motion.theme])}</span>${statusBadge(motion)}`;
  $('[data-detail-context]').textContent = motion.context;
  $('[data-detail-summary]').textContent = motion.summary;
  $('[data-side-list="pro"]').innerHTML = motion.pro.map((a) => argumentHTML(a, 'pro')).join('');
  $('[data-side-list="con"]').innerHTML = motion.con.map((a) => argumentHTML(a, 'con')).join('');
  $('[data-detail-sources]').innerHTML = motion.sources
    .map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a></li>`)
    .join('');
  $('[data-detail-propose]').href = `proposer.html?motion=${motion.id}`;
  $('[data-detail-arena]').href = `arene.html?motion=${motion.id}`;

  const hero = root.querySelector('.c-detail-hero');
  hero?.closest('picture')?.querySelectorAll('source, img').forEach((el) => {
    for (const attr of ['srcset', 'src']) {
      const value = el.getAttribute(attr);
      if (value) el.setAttribute(attr, value.replace(/motion-[a-z-]+?-(\d+)/g, `motion-${motion.id}-$1`));
    }
  });
  return motion;
}
