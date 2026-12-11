/*
 * Comment ça marche : le formulaire de filtres est un vrai formulaire GET
 * (debats.html?theme=…&statut=…&q=…). Sans JS, il recharge simplement la page.
 * Avec JS, on lit ces paramètres au chargement, on masque les cartes qui ne
 * correspondent pas, puis on filtre en direct à chaque saisie sans recharger,
 * en gardant l'URL à jour (history.replaceState) pour pouvoir la partager.
 * Il existe deux copies du formulaire (barre latérale et popover mobile) : elles
 * sont synchronisées.
 */
import { announce } from './a11y.js';

const normalize = (text) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

function readState(form) {
  const data = new FormData(form);
  return { theme: data.get('theme') ?? '', statut: data.get('statut') ?? '', q: data.get('q') ?? '' };
}

function writeState(form, state) {
  form.elements.q.value = state.q;
  for (const key of ['theme', 'statut']) {
    const input = form.querySelector(`input[name="${key}"][value="${CSS.escape(state[key])}"]`);
    if (input) input.checked = true;
  }
}

function apply(state, { speak = true } = {}) {
  const items = [...document.querySelectorAll('[data-motion-list] > li')];
  const query = normalize(state.q);
  let shown = 0;
  for (const item of items) {
    const match =
      (!state.theme || item.dataset.themeKey === state.theme) &&
      (!state.statut || item.dataset.status === state.statut) &&
      (!query || normalize(item.dataset.title).includes(query));
    item.hidden = !match;
    if (match) shown += 1;
  }
  const label = `${shown} motion${shown > 1 ? 's' : ''}`;
  document.querySelector('[data-results-count]').textContent = label;
  document.querySelector('[data-empty]').hidden = shown > 0;
  if (speak) announce(`${label} affichée${shown > 1 ? 's' : ''}`);

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(state)) if (value) params.set(key, value);
  const url = params.size ? `?${params}` : location.pathname.split('/').pop();
  history.replaceState(null, '', url);
}

export function initFilters() {
  const forms = [...document.querySelectorAll('[data-filters]')];
  if (!forms.length) return;
  const params = new URLSearchParams(location.search);
  const initial = { theme: params.get('theme') ?? '', statut: params.get('statut') ?? '', q: params.get('q') ?? '' };
  forms.forEach((form) => writeState(form, initial));
  apply(initial, { speak: false });

  for (const form of forms) {
    const update = () => {
      const state = readState(form);
      forms.filter((f) => f !== form).forEach((f) => writeState(f, state));
      apply(state);
    };
    form.addEventListener('input', update);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      update();
      form.closest('[popover]')?.hidePopover();
    });
  }
}

/** Called after the list is re-rendered from JSON so filters apply to the new nodes. */
export function reapplyFilters() {
  const form = document.querySelector('[data-filters]');
  if (form) apply(readState(form), { speak: false });
}
