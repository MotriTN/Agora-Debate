/*
 * How it works: the home page replaces its static content with live data:
 * the top 3 trending debates, the latest arguments ("Happening now") and the
 * three most divided debates. If loading fails, the static HTML simply stays.
 */
import { api } from './api.js';
import { cardHTML, activityHTML, esc } from './render.js';

export async function initHome() {
  try {
    const [hot, activity, divided] = await Promise.all([
      api.listDebates({ sort: 'hot', limit: 3 }),
      api.activity(6),
      api.listDebates({ sort: 'divided', limit: 3 }),
    ]);
    document.querySelector('[data-home-trending]').innerHTML = hot.map((d) => cardHTML(d, 'h3')).join('');
    document.querySelector('[data-home-activity]').innerHTML = activity.map(activityHTML).join('');
    document.querySelector('[data-home-divided]').innerHTML = divided
      .map((d) => {
        const v = Math.round(d.divided * 100);
        return `<li class="c-bars__row"><span class="c-bars__label"><a href="debat.html?id=${encodeURIComponent(d.id)}">${esc(d.title)}</a><span>${v}%</span></span>
<span class="c-bars__track" aria-hidden="true"><span class="c-bars__fill" style="--value: ${v}%"></span></span></li>`;
      })
      .join('');
  } catch {
    /* Static fallback stays. */
  }
}
