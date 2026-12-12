/*
 * How it works: the debate page (debat.html?id=…).
 * 1. Load the debate, its arguments and "my state" (my stance, my votes, my
 *    "changed my mind" marks) from api.js, and fill the static template.
 * 2. Arguments are grouped by side and sorted by strength (Convincing votes +
 *    3 × minds changed). Rebuttals are nested under the argument they answer.
 * 3. One click handler (event delegation) serves every action button:
 *    Convincing, Changed my mind, Rebut, Report, Delete.
 * 4. The stance box moves the meter and the 14-day opinion curve (SVG).
 * 5. Online, every POLL_SECONDS we ask how many new arguments exist and show a
 *    "N new arguments" pill instead of jumping the page.
 * 6. Moderators get a small toolbar: pin, close/reopen, official summary.
 */
import { api, MODE } from './api.js';
import { POLL_SECONDS } from './config.js';
import { esc, icon, ago, meterHTML, badges, byline, pictureHTML, imageName, percent } from './render.js';
import { getIdentity } from './identity.js';
import { announce, toast } from './a11y.js';

const $ = (sel) => document.querySelector(sel);
let debate;
let args = [];
let mine = { side: null, votes: [], deltas: [] };
let me;
let lastLoad = new Date().toISOString();
let onRendered = () => {};

const strength = (a) => a.votes + 3 * a.deltas;

function argumentHTML(a) {
  const isMine = a.author === getIdentity().id;
  const voted = mine.votes.includes(a.id);
  const delta = mine.deltas.includes(a.id);
  const replies = args.filter((r) => r.parent_id === a.id).sort((x, y) => x.created_at.localeCompare(y.created_at));
  const open = debate.status === 'open';
  const source = a.source_url ? `<a class="c-argument__source" href="${esc(a.source_url)}" rel="noopener nofollow">${icon('external')} Source</a>` : '';
  return `<li class="c-argument c-argument--${a.side}" data-argument-id="${a.id}">
<div class="c-argument__head">${byline(a.author, a.author_pseudo, a.author_hue, a.author_role)}<span>${ago(a.created_at)}</span></div>
<p class="c-argument__text" dir="auto">${esc(a.body)}</p>
${source}
<div class="c-argument__footer">
<span class="c-delta-count">${a.deltas ? `${icon('ai')} changed ${a.deltas} mind${a.deltas > 1 ? 's' : ''}` : ''}</span>
<div class="c-actions">
<button class="c-action" type="button" data-action="vote" aria-pressed="${voted}" ${isMine ? 'disabled' : ''} aria-label="Convincing (${a.votes})">${icon('thumb')} ${a.votes}</button>
<button class="c-action" type="button" data-action="delta" aria-pressed="${delta}" ${isMine || delta || !open ? 'disabled' : ''}>${icon('ai')} Changed my mind</button>
${open ? `<button class="c-action" type="button" data-action="reply">${icon('chat')} Rebut</button>` : ''}
<button class="c-action" type="button" data-action="report" aria-label="Report this argument">${icon('alert')}</button>
${isMine ? `<button class="c-action" type="button" data-action="delete" aria-label="Delete my argument">${icon('close')}</button>` : ''}
</div></div>
${replies.length ? `<ol class="c-replies">${replies.map(replyHTML).join('')}</ol>` : ''}
</li>`;
}

function replyHTML(r) {
  const isMine = r.author === getIdentity().id;
  return `<li class="c-reply" data-argument-id="${r.id}">
<div class="c-argument__head">${byline(r.author, r.author_pseudo, r.author_hue, r.author_role)}<span><span class="c-badge c-badge--${r.side}">${icon(r.side)} ${r.side === 'pro' ? 'For' : 'Against'}</span> · ${ago(r.created_at)}</span></div>
<p dir="auto">${esc(r.body)}</p>
<div class="c-actions">
<button class="c-action" type="button" data-action="vote" aria-pressed="${mine.votes.includes(r.id)}" ${isMine ? 'disabled' : ''} aria-label="Convincing (${r.votes})">${icon('thumb')} ${r.votes}</button>
<button class="c-action" type="button" data-action="report" aria-label="Report this rebuttal">${icon('alert')}</button>
${isMine ? `<button class="c-action" type="button" data-action="delete" aria-label="Delete my rebuttal">${icon('close')}</button>` : ''}
</div></li>`;
}

function renderArguments() {
  for (const side of ['pro', 'con']) {
    const top = args.filter((a) => !a.parent_id && a.side === side).sort((x, y) => strength(y) - strength(x));
    $(`[data-side-list="${side}"]`).innerHTML = top.length
      ? top.map(argumentHTML).join('')
      : `<li class="c-empty">No ${side === 'pro' ? 'For' : 'Against'} argument yet. Be the first!</li>`;
    $(`[data-count="${side}"]`).textContent = top.length;
  }
  onRendered();
}

function renderStance() {
  $('[data-detail-meter]').innerHTML = meterHTML(debate.pro, debate.con);
  document.querySelectorAll('[data-stance] [data-side]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.side === mine.side));
    b.disabled = debate.status !== 'open';
  });
  $('[data-stance-status]').textContent = debate.status !== 'open'
    ? 'This debate is closed: stances are frozen.'
    : mine.side
      ? `You stand ${mine.side === 'pro' ? 'For' : 'Against'}. Click again to withdraw.`
      : 'Your stance is anonymous.';
  const composerSide = document.querySelector(`[data-argument-form] input[value="${mine.side}"]`);
  if (composerSide && !document.querySelector('[data-argument-form] input[name="side"]:checked')) composerSide.checked = true;
}

const GEN_LABEL = { genz: 'Gen Z', millennial: 'Millennials', genx: 'Gen X', senior: '58+' };

async function renderBreakdown() {
  const box = $('[data-breakdown]');
  try {
    const b = await api.breakdown(debate.id);
    const rows = (b.generations ?? []).map((g) => {
      const p = percent(Number(g.pro), Number(g.con));
      return `<li class="c-bars__row"><span class="c-bars__label"><span>${GEN_LABEL[g.generation] ?? g.generation}</span><span>For ${p}%</span></span>
<span class="c-meter__bar" aria-hidden="true"><span class="c-meter__fill" style="--pro: ${p}%"></span></span></li>`;
    });
    const regions = (b.regions ?? []).slice(0, 5).map((r) => `<li>${esc(r.region)}: For ${percent(Number(r.pro), Number(r.con))}% (${Number(r.pro) + Number(r.con)})</li>`);
    box.innerHTML = rows.length
      ? `<ul class="c-bars" role="list">${rows.join('')}</ul>${regions.length ? `<p class="u-muted u-mt-4">By governorate (declared):</p><ul class="c-region-list">${regions.join('')}</ul>` : ''}`
      : '<p class="u-muted">Not enough declared ages yet. <a href="profil.html">Add yours</a> (optional, anonymous).</p>';
  } catch {
    box.replaceChildren();
  }
}

async function renderSpark() {
  const box = $('[data-spark]');
  try {
    const days = await api.history(debate.id);
    const values = days.map((d) => percent(Number(d.pro), Number(d.con)));
    const w = 140;
    const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${40 - (v / 100) * 40}`).join(' ');
    box.innerHTML = `<svg viewBox="0 0 ${w} 40" preserveAspectRatio="none" role="img" aria-label="Share of For over 14 days: from ${values[0]}% to ${values.at(-1)}%">
<line class="c-spark__mid" x1="0" y1="20" x2="${w}" y2="20"></line><polyline class="c-spark__line" points="${pts}"></polyline></svg>
<span>For over 14 days: ${values[0]}% → ${values.at(-1)}%</span>`;
  } catch {
    box.replaceChildren();
  }
}

function renderHeader() {
  document.title = `${debate.title} · Hiwar`;
  $('[data-crumb]').textContent = debate.title;
  const h1 = $('[data-detail-title]');
  h1.textContent = debate.title;
  h1.style.viewTransitionName = `motion-${debate.id}`;
  $('[data-detail-meta]').innerHTML = badges(debate);
  $('[data-detail-byline]').innerHTML = debate.author_pseudo
    ? `Started by ${byline(debate.author, debate.author_pseudo, debate.author_hue, debate.author_role)} · ${ago(debate.created_at)}`
    : 'Starting debate from the Hiwar team.';
  $('[data-detail-context]').textContent = debate.context || 'No context given.';
  $('[data-detail-summary]').textContent = debate.summary || 'No official summary yet: moderators write one when the debate matures.';
  $('[data-detail-sources]').innerHTML = (debate.sources ?? []).length
    ? debate.sources.map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a></li>`).join('')
    : '<li>Sources are attached to individual arguments.</li>';
  $('[data-detail-arena]').href = `arene.html?motion=${encodeURIComponent(debate.id)}`;
  $('[data-detail-image]').innerHTML = pictureHTML(imageName(debate), '(width >= 75rem) 75rem, 100vw', 'c-detail-hero');
  $('[data-composer]').hidden = debate.status !== 'open';
  $('[data-sensitive-note]').hidden = !debate.sensitive;
}

function renderModBar() {
  const bar = $('[data-mod-bar]');
  if (me?.role !== 'moderator') return;
  bar.hidden = false;
  bar.innerHTML = `${icon('lock')}<div class="l-cluster" style="--cluster-gap: var(--space-2)"><strong>Moderator tools</strong>
<button class="c-button c-button--small" type="button" data-mod="${debate.pinned ? 'unpin' : 'pin'}">${debate.pinned ? 'Unpin' : 'Pin to front page'}</button>
<button class="c-button c-button--small" type="button" data-mod="${debate.status === 'open' ? 'close' : 'reopen'}">${debate.status === 'open' ? 'Close debate' : 'Reopen debate'}</button>
<button class="c-button c-button--small" type="button" data-mod="summary">Write official summary</button>
<a class="c-button c-button--small c-button--ghost" href="moderation.html">Report queue</a></div>`;
}

async function refresh() {
  [debate, args, mine] = await Promise.all([api.getDebate(debate.id), api.listArguments(debate.id), api.myState(debate.id)]);
  lastLoad = new Date().toISOString();
  renderHeader();
  renderStance();
  renderArguments();
  renderModBar();
}

async function act(fn, success) {
  try {
    const result = await fn();
    if (success) {
      toast(success);
      announce(success);
    }
    return result;
  } catch (error) {
    toast(error.message, 'error');
    return null;
  }
}

function openReport(type, id) {
  const dialog = $('[data-report-dialog]');
  dialog.dataset.type = type;
  dialog.dataset.id = id;
  dialog.showModal();
}

function replyForm(li) {
  if (li.querySelector('[data-reply-form]')) return li.querySelector('[data-reply-form] textarea').focus();
  const form = document.createElement('form');
  form.className = 'c-inline-form';
  form.dataset.replyForm = '';
  const id = `reply-${li.dataset.argumentId}`;
  form.innerHTML = `<label class="c-field__label" for="${id}">Your rebuttal (defends the other side)</label>
<textarea class="c-field__control" id="${id}" rows="3" minlength="20" maxlength="1200" required></textarea>
<div class="c-composer__actions"><button class="c-button c-button--small" type="button" data-cancel>Cancel</button>
<button class="c-button c-button--small c-button--primary" type="submit">${icon('send')} Post rebuttal</button></div>`;
  li.querySelector('.c-argument__footer').after(form);
  form.querySelector('textarea').focus();
  form.querySelector('[data-cancel]').addEventListener('click', () => form.remove());
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = form.querySelector('textarea').value.trim();
    if (body.length < 20) return toast('A rebuttal must be at least 20 characters.', 'error');
    const ok = await act(() => api.postArgument({ debateId: debate.id, body, parentId: Number(li.dataset.argumentId) }), 'Rebuttal posted');
    if (ok) await refresh();
  });
}

function bindActions() {
  document.querySelector('[data-detail]').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action]');
    if (btn) {
      const li = btn.closest('[data-argument-id]');
      const id = Number(li.dataset.argumentId);
      const action = btn.dataset.action;
      if (action === 'reply') return replyForm(li);
      if (action === 'report') return openReport('argument', id);
      if (action === 'delete') {
        if (await act(() => api.deleteOwn('argument', id), 'Deleted')) await refresh();
        return;
      }
      btn.disabled = true;
      const msg = action === 'vote' ? null : 'You changed your mind: your stance follows this argument';
      const res = await act(() => (action === 'vote' ? api.toggleVote(id) : api.giveDelta(id)), msg);
      if (res) await refresh();
      else btn.disabled = false;
      return;
    }
    const side = e.target.closest('[data-stance] [data-side]');
    if (side) {
      const next = mine.side === side.dataset.side ? null : side.dataset.side;
      const res = await act(() => api.setStance(debate.id, next), next ? `Stance saved: ${next === 'pro' ? 'For' : 'Against'}` : 'Stance withdrawn');
      if (res) {
        await refresh();
        renderSpark();
        renderBreakdown();
      }
      return;
    }
    const mod = e.target.closest('[data-mod]');
    if (mod) {
      if (mod.dataset.mod === 'summary') {
        const dialog = $('[data-summary-dialog]');
        dialog.querySelector('textarea').value = debate.summary ?? '';
        return dialog.showModal();
      }
      if (await act(() => api.modAction(mod.dataset.mod, 'debate', debate.id, ''), 'Done: recorded in the public log')) await refresh();
    }
  });

  $('[data-report-debate]').addEventListener('click', () => openReport('debate', debate.id));

  $('[data-report-dialog]').addEventListener('close', async (e) => {
    const dialog = e.target;
    if (dialog.returnValue !== 'confirm') return;
    const reason = dialog.querySelector('input[name="reason"]:checked').value;
    const res = await act(() => api.report(dialog.dataset.type, dialog.dataset.id, reason));
    if (!res) return;
    toast(res.hidden
      ? `Thank you. The content is now hidden pending review${MODE === 'demo' ? ' (in demo mode one report is enough; online it takes 3)' : ''}.`
      : `Thank you. ${res.reports}/3 reports.`);
    if (dialog.dataset.type === 'debate' && res.hidden) location.href = 'debats.html';
    else await refresh();
  });

  $('[data-summary-dialog]').addEventListener('close', async (e) => {
    if (e.target.returnValue !== 'confirm') return;
    const text = e.target.querySelector('textarea').value.trim();
    if (await act(() => api.modAction('summary', 'debate', debate.id, text), 'Official summary published')) await refresh();
  });

  const form = $('[data-argument-form]');
  const body = form.elements.body;
  const count = form.querySelector('[data-char-count]');
  body.addEventListener('input', () => {
    const n = body.value.trim().length;
    count.textContent = n < 80 ? `${n} / 80 characters minimum` : `${n} characters ✓`;
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const error = form.querySelector('#composer-error');
    const side = form.elements.side.value;
    const text = body.value.trim();
    error.textContent = !side ? 'Choose For or Against.' : text.length < 80 ? 'An argument must be at least 80 characters.' : '';
    body.setAttribute('aria-invalid', String(Boolean(error.textContent)));
    if (error.textContent) return (side ? body : form.querySelector('input[name="side"]')).focus();
    const source = form.elements.source.value.trim();
    if (source && !/^https?:\/\//.test(source)) return toast('The source must start with https://', 'error');
    const ok = await act(() => api.postArgument({ debateId: debate.id, side, body: text, source }), 'Argument posted');
    if (ok) {
      form.reset();
      count.textContent = 'At least 80 characters: one idea, a justification, an example if possible.';
      await refresh();
      document.querySelector(`[data-argument-id="${ok.id}"]`)?.scrollIntoView({ block: 'center' });
    }
  });
}

function startPolling() {
  if (MODE !== 'online') return;
  let pill;
  setInterval(async () => {
    if (document.hidden) return;
    try {
      const n = await api.countSince(debate.id, lastLoad);
      if (!n) return;
      if (!pill) {
        pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'c-button c-button--primary c-button--small c-new-pill';
        pill.addEventListener('click', async () => {
          pill.remove();
          pill = null;
          await refresh();
          announce('New arguments loaded');
        });
        document.querySelector('.l-debate').before(pill);
      }
      pill.textContent = `${n} new argument${n > 1 ? 's' : ''} · show`;
    } catch {
      /* Try again next tick. */
    }
  }, POLL_SECONDS * 1000);
}

/** Returns the loaded debate so AI modules can use it; `afterRender` runs after each re-render. */
export async function initThread({ afterRender } = {}) {
  const root = $('[data-detail]');
  const id = new URLSearchParams(location.search).get('id') ?? root.dataset.detailId;
  try {
    debate = await api.getDebate(id);
  } catch (error) {
    toast(error.message, 'error');
    return null;
  }
  if (!debate) {
    $('[data-detail-title]').textContent = 'Debate not found';
    $('[data-detail-context]').textContent = 'It may have been removed by moderators or by its author.';
    return null;
  }
  if (afterRender) onRendered = afterRender;
  me = await api.me().catch(() => null);
  await refresh();
  renderSpark();
  renderBreakdown();
  bindActions();
  startPolling();
  return {
    debate,
    getSide: () => mine.side,
    /** Plain-text view of the thread for the AI modules. */
    asMotion: () => ({
      id: debate.id,
      title: debate.title,
      pro: args.filter((a) => !a.parent_id && a.side === 'pro').map((a) => ({ text: a.body })),
      con: args.filter((a) => !a.parent_id && a.side === 'con').map((a) => ({ text: a.body })),
    }),
  };
}
