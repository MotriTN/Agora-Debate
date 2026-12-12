/*
 * How it works: profil.html?u=<id> shows someone's public profile; without ?u= it
 * shows mine, with a form to change my username and bio. Stats come from the
 * profile_public view; the leaderboard ranks by minds changed, then votes.
 */
import { api, GENERATIONS, GOVERNORATES } from './api.js';
import { getIdentity, avatar } from './identity.js';
import { esc, icon, activityHTML } from './render.js';
import { toast } from './a11y.js';

export async function initProfile() {
  const id = new URLSearchParams(location.search).get('u') ?? getIdentity().id;
  const own = id === getIdentity().id;
  try {
    const [p, list, board] = await Promise.all([own ? api.me() : api.getProfile(id), api.profileArguments(id), api.leaderboard(10)]);
    document.querySelector('[data-leaderboard]').innerHTML = board
      .map((b) => `<li class="c-leaderboard__item">${avatar(b.pseudo, b.hue)}<a href="profil.html?u=${encodeURIComponent(b.id)}"><strong>${esc(b.pseudo)}</strong></a><span class="u-muted">${b.deltas_received} ${icon('ai')} · ${b.votes_received} ${icon('thumb')}</span></li>`)
      .join('');
    if (!p) return;
    const role = p.role === 'moderator' ? `<span class="c-badge c-badge--mod">${icon('lock')} Moderator</span>` : '';
    const banned = p.banned ? '<span class="c-badge c-badge--con">Blocked (read-only)</span>' : '';
    document.querySelector('[data-profile-head]').innerHTML = `<header class="c-profile-head">${avatar(p.pseudo, p.hue, 'lg')}
<div class="l-stack" style="--stack-gap: var(--space-2)"><p class="u-eyebrow">${own ? 'My profile' : 'Profile'}</p><h1>${esc(p.pseudo)}</h1>
<div class="l-cluster">${role}${banned}${p.generation ? `<span class="c-badge">${GENERATIONS[p.generation]}</span>` : ''}${p.region ? `<span class="c-badge">${esc(p.region)}</span>` : ''}</div><p>${esc(p.bio || (own ? 'Add a short bio below.' : ''))}</p>
<div class="c-stats"><div class="c-stat"><span class="c-stat__label">Arguments</span><span class="c-stat__value">${p.arguments}</span></div>
<div class="c-stat"><span class="c-stat__label">Debates started</span><span class="c-stat__value">${p.debates}</span></div>
<div class="c-stat"><span class="c-stat__label">Convincing votes</span><span class="c-stat__value">${p.votes_received}</span></div>
<div class="c-stat"><span class="c-stat__label">Minds changed</span><span class="c-stat__value">${p.deltas_received}</span></div></div></div></header>`;
    document.title = `${p.pseudo} · Hiwar`;
    const section = document.querySelector('[data-profile-args-section]');
    section.hidden = false;
    document.querySelector('[data-profile-args]').innerHTML = list.length ? list.map(activityHTML).join('') : '<li class="c-empty">No argument yet.</li>';
    if (own) {
      const box = document.querySelector('[data-profile-edit]');
      box.hidden = false;
      const form = box.querySelector('form');
      form.elements.pseudo.value = p.pseudo;
      form.elements.bio.value = p.bio ?? '';
      form.elements.generation.innerHTML = `<option value="">Prefer not to say</option>${Object.entries(GENERATIONS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}`;
      form.elements.region.innerHTML = `<option value="">Prefer not to say</option>${GOVERNORATES.map((g) => `<option>${g}</option>`).join('')}`;
      form.elements.generation.value = p.generation ?? '';
      form.elements.region.value = p.region ?? '';
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!form.reportValidity()) return;
        try {
          await api.updateProfile({ pseudo: form.elements.pseudo.value, bio: form.elements.bio.value, generation: form.elements.generation.value, region: form.elements.region.value });
          toast('Profile saved');
          initProfile();
        } catch (error) {
          toast(error.message, 'error');
        }
      });
    }
  } catch (error) {
    toast(error.message, 'error');
  }
}
