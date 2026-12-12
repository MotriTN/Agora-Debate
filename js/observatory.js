/*
 * How it works: the Observatory calls api.observatory(), which returns aggregated,
 * anonymous numbers (totals, opinion by theme, where minds change, the most
 * convincing arguments). Bars are pure CSS (a --value custom property). The open
 * data buttons build a CSV or JSON file in the browser and download it.
 */
import { api, THEMES } from './api.js';
import { esc, percent } from './render.js';
import { toast } from './a11y.js';

const download = (name, type, text) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
};

export async function initObservatory() {
  try {
    const o = await api.observatory();
    const t = o.totals;
    const stat = (label, v) => `<div class="c-stat"><span class="c-stat__label">${label}</span><span class="c-stat__value">${v ?? 0}</span></div>`;
    document.querySelector('[data-obs-totals]').innerHTML = stat('Debates', t.debates) + stat('Arguments', t.arguments) + stat('Rebuttals', t.rebuttals)
      + stat('Stances taken', t.opinions) + stat('Minds changed', t.mind_changes) + stat('Sourced arguments', t.with_source) + stat('Participants', t.participants);
    document.querySelector('[data-obs-themes]').innerHTML = (o.themes ?? []).map((th) => {
      const p = percent(Number(th.pro), Number(th.con));
      return `<li class="c-bars__row"><span class="c-bars__label"><span>${esc(THEMES[th.theme] ?? th.theme)} (${th.debates})</span><span>For ${p}%</span></span>
<span class="c-meter__bar" aria-hidden="true"><span class="c-meter__fill" style="--pro: ${p}%"></span></span></li>`;
    }).join('');
    const max = Math.max(1, ...o.shifts.map((s) => Number(s.mind_changes)));
    document.querySelector('[data-obs-shifts]').innerHTML = o.shifts.map((s) => `<li class="c-bars__row"><span class="c-bars__label"><a href="debat.html?id=${encodeURIComponent(s.id)}">${esc(s.title)}</a><span>${s.mind_changes} · ${s.rate}%</span></span>
<span class="c-bars__track" aria-hidden="true"><span class="c-bars__fill" style="--value: ${(100 * s.mind_changes) / max}%"></span></span></li>`).join('');
    document.querySelector('[data-obs-convincing]').innerHTML = o.convincing.map((a) => `<li class="c-quote-card"><p>${esc(a.excerpt)}${a.excerpt.length >= 200 ? '…' : ''}</p>
<p class="c-activity__meta"><strong>${esc(a.author_pseudo ?? 'Hiwar')}</strong> · ${a.deltas} minds changed · ${a.votes} convinced · <a href="debat.html?id=${encodeURIComponent(a.debate_id)}">${esc(a.debate_title)}</a></p></li>`).join('');
    document.querySelector('[data-obs-gap]').innerHTML = (o.generation_gap ?? []).map((g) => `<li class="c-gap"><a href="debat.html?id=${encodeURIComponent(g.id)}">${esc(g.title)}</a>
<span class="c-gap__bars"><span class="c-gap__row"><span>Gen Z</span><span class="c-bars__track" aria-hidden="true"><span class="c-bars__fill c-bars__fill--genz" style="--value: ${g.genz_pro}%"></span></span><strong>${g.genz_pro}%</strong></span>
<span class="c-gap__row"><span>42+</span><span class="c-bars__track" aria-hidden="true"><span class="c-bars__fill" style="--value: ${g.older_pro}%"></span></span><strong>${g.older_pro}%</strong></span></span>
<span class="u-muted">Gap: ${g.gap} points (share For)</span></li>`).join('');
    document.querySelector('[data-obs-updated]').textContent = `Updated ${new Date(o.generated_at).toLocaleString('en-GB')}.`;
    document.querySelectorAll('[data-export]').forEach((b) => b.addEventListener('click', async () => {
      const rows = await api.listDebates({ sort: 'new', limit: 500 });
      const cols = ['id', 'title', 'theme', 'status', 'pro', 'con', 'arguments', 'replies', 'divided', 'created_at'];
      if (b.dataset.export === 'json') download('hiwar-debates.json', 'application/json', JSON.stringify({ observatory: o, debates: rows.map((r) => Object.fromEntries(cols.map((c) => [c, r[c]]))) }, null, 2));
      else download('hiwar-debates.csv', 'text/csv', [cols.join(','), ...rows.map((r) => cols.map((c) => `"${String(r[c] ?? '').replaceAll('"', '""')}"`).join(','))].join('\n'));
    }));
  } catch (error) {
    toast(error.message, 'error');
  }
}
