/*
 * How it works: small HTML builders shared by every page (debate card, meter,
 * badges, avatar, relative time). Each one takes data from api.js and returns an
 * HTML string; every user-written text goes through esc() first so nobody can
 * inject HTML.
 */
import { THEMES } from './api.js';
import { avatar } from './identity.js';

export const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const icon = (name, cls = 'u-icon') => `<svg class="${cls}" aria-hidden="true" focusable="false"><use href="#i-${name}"></use></svg>`;

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
export function ago(iso) {
  const s = (Date.parse(iso) - Date.now()) / 1000;
  const steps = [[60, 'second'], [3600, 'minute'], [86400, 'hour'], [604800, 'day'], [2629800, 'week'], [31557600, 'month'], [Infinity, 'year']];
  const div = { second: 1, minute: 60, hour: 3600, day: 86400, week: 604800, month: 2629800, year: 31557600 };
  for (const [limit, unit] of steps) if (Math.abs(s) < limit) return rtf.format(Math.round(s / div[unit]), unit);
  return '';
}

export function percent(pro, con) {
  return pro + con ? Math.round((100 * pro) / (pro + con)) : 50;
}

export function meterHTML(pro, con) {
  const p = percent(pro, con);
  return `<div class="c-meter" data-meter><div class="c-meter__bar" role="img" aria-label="For ${p}%, Against ${100 - p}%">
<span class="c-meter__fill" style="--pro: ${p}%"></span></div><div class="c-meter__labels" aria-hidden="true">
<span class="c-meter__label c-meter__label--pro">${icon('pro')} For ${p}%</span>
<span class="c-meter__label c-meter__label--con">${icon('con')} Against ${100 - p}%</span></div></div>`;
}

export function badges(d) {
  return [
    d.pinned ? `<span class="c-badge c-badge--pinned">${icon('trophy')} Featured</span>` : '',
    d.sensitive ? `<span class="c-badge c-badge--sensitive">${icon('alert')} Sensitive</span>` : '',
    `<span class="c-badge">${esc(THEMES[d.theme] ?? d.theme)}</span>`,
    d.status === 'open' ? `<span class="c-badge c-badge--open">${icon('chat')} Open</span>` : `<span class="c-badge c-badge--closed">${icon('lock')} Closed</span>`,
  ].join('');
}

/** Seeded debates have their own artwork; community debates use their theme cover. */
const SEEDED = new Set(['bac-25-percent', 'private-tutoring', 'brain-drain', 'derja-at-school',
  'wedding-costs', 'water-pricing', 'interior-investment', 'military-service']);
export const imageName = (d) => (SEEDED.has(d.id) ? `motion-${d.id}` : `theme-${d.theme}`);

export function pictureHTML(name, sizes, cls = '') {
  const set = (ext) => [480, 800, 1200].map((w) => `assets/img/${name}-${w}.${ext} ${w}w`).join(', ');
  return `<picture><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}">
<img${cls ? ` class="${cls}"` : ''} src="assets/img/${name}-800.jpg" srcset="${set('jpg')}" sizes="${sizes}" width="1200" height="750" alt="" loading="lazy" decoding="async"></picture>`;
}

export function byline(id, pseudo, hue, role, size = 'sm') {
  const mod = role === 'moderator' ? ` <span class="c-badge c-badge--mod">${icon('lock')} Mod</span>` : '';
  if (!pseudo) return `<span class="c-byline">${avatar('Hiwar', 210, size)}Hiwar team</span>`;
  return `<a class="c-byline" href="profil.html?u=${encodeURIComponent(id)}">${avatar(pseudo, hue, size)}${esc(pseudo)}</a>${mod}`;
}

export function cardHTML(d, heading = 'h2') {
  return `<li class="c-motion-card-wrap"><article class="c-motion-card">
${pictureHTML(imageName(d), '(width >= 64rem) 22rem, (width >= 40rem) 50vw, 100vw')}
<div class="c-motion-card__body">
<div class="c-motion-card__meta">${badges(d)}</div>
<${heading} class="c-motion-card__title"><a href="debat.html?id=${encodeURIComponent(d.id)}" style="view-transition-name: motion-${esc(d.id)}">${esc(d.title)}</a></${heading}>
${meterHTML(d.pro, d.con)}
<p class="c-motion-card__count">${icon('users')} ${d.arguments} arguments · ${d.replies} rebuttals · ${d.pro + d.con} stances</p>
</div></article></li>`;
}

export function activityHTML(a) {
  const side = a.side === 'pro' ? 'For' : 'Against';
  return `<li class="c-activity__item">${avatar(a.author_pseudo ?? 'Hiwar', a.author_hue ?? 210)}<div class="u-flow" style="--flow-space: var(--space-1)">
<p class="c-activity__meta"><strong>${esc(a.author_pseudo ?? 'Hiwar')}</strong> <span class="c-badge c-badge--${a.side}">${icon(a.side)} ${side}</span>
${a.parent_id ? '<span>rebutted on</span>' : ''} <a href="debat.html?id=${encodeURIComponent(a.debate_id)}">${esc(a.debate_title)}</a> <span>· ${ago(a.created_at)}</span></p>
<p dir="auto">${esc((a.excerpt ?? a.body ?? '').slice(0, 180))}${(a.excerpt ?? a.body ?? '').length > 170 ? '…' : ''}</p></div></li>`;
}
