/*
 * How it works: the Debates page. The sort tabs and filter forms are real GET forms
 * (debats.html?sort=…&theme=…&q=…), so they work without JS. With JS, we read the
 * same URL parameters, ask api.listDebates() for matching debates (the server sorts
 * by trending, newest, most divided or most active), render the cards and keep the
 * URL in sync so a filtered view can be shared. The sidebar and mobile popover
 * copies of the form stay in sync.
 */
import { api } from './api.js';
import { cardHTML } from './render.js';
import { announce } from './a11y.js';

let timer;

function readState() {
  const p = new URLSearchParams(location.search);
  return { sort: p.get('sort') ?? 'hot', theme: p.get('theme') ?? '', q: p.get('q') ?? '' };
}

function writeForms(state) {
  for (const form of document.querySelectorAll('[data-filters]')) {
    form.elements.q.value = state.q;
    const radio = form.querySelector(`input[name="theme"][value="${CSS.escape(state.theme)}"]`);
    if (radio) radio.checked = true;
  }
  const tab = document.querySelector(`[data-sort-tabs] input[value="${CSS.escape(state.sort)}"]`);
  if (tab) tab.checked = true;
}

async function load(state, speak = true) {
  const list = document.querySelector('[data-motion-list]');
  list.setAttribute('aria-busy', 'true');
  try {
    const debates = await api.listDebates(state);
    list.innerHTML = debates.map((d) => cardHTML(d)).join('');
    const label = `${debates.length} debate${debates.length === 1 ? '' : 's'}`;
    document.querySelector('[data-results-count]').textContent = label;
    document.querySelector('[data-empty]').hidden = debates.length > 0;
    if (speak) announce(`${label} shown`);
  } catch (error) {
    document.querySelector('[data-results-count]').textContent = error.message;
  } finally {
    list.setAttribute('aria-busy', 'false');
  }
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(state)) if (v && !(k === 'sort' && v === 'hot')) params.set(k, v);
  history.replaceState(null, '', params.size ? `?${params}` : 'debats.html');
}

export function initFilters() {
  const state = readState();
  writeForms(state);
  load(state, false);

  const update = (patch, form) => {
    Object.assign(state, patch);
    writeForms(state);
    clearTimeout(timer);
    timer = setTimeout(() => load(state), 250);
    form?.closest('[popover]')?.hidePopover();
  };
  document.querySelector('[data-sort-tabs]')?.addEventListener('change', (e) => update({ sort: e.target.value }));
  for (const form of document.querySelectorAll('[data-filters]')) {
    form.addEventListener('input', () => update({ q: form.elements.q.value, theme: form.elements.theme.value }));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      update({ q: form.elements.q.value, theme: form.elements.theme.value }, form);
    });
  }
}
