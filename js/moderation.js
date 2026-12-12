/*
 * How it works: everyone sees the public moderation log. A device without the
 * moderator role sees the code form; with the right code the database gives it the
 * role. Moderators then see the report queue (reported posts with reasons) and act:
 * hide, restore, dismiss reports, block the author. Every action goes through
 * api.modAction(), which the database records in the public log.
 */
import { api } from './api.js';
import { esc, icon, ago } from './render.js';
import { avatar } from './identity.js';
import { toast } from './a11y.js';

const LABEL = { hide: 'hid', restore: 'restored', dismiss: 'dismissed reports on', close: 'closed', reopen: 'reopened', pin: 'pinned', unpin: 'unpinned', summary: 'wrote the summary of', ban: 'blocked a device', unban: 'unblocked a device', new_moderator: 'joined the moderators' };

async function renderLog() {
  const log = await api.modLog();
  document.querySelector('[data-mod-log]').innerHTML = log.length
    ? log.map((l) => `<li class="c-log__item">${avatar(l.moderator_pseudo ?? '?', l.moderator_hue ?? 20)}<div><strong>${esc(l.moderator_pseudo ?? 'A moderator')}</strong> ${LABEL[l.action] ?? esc(l.action)}
${l.debate_title ? `<a href="debat.html?id=${encodeURIComponent(l.debate_id)}">${esc(l.debate_title)}</a>` : ''} ${l.target_type === 'argument' ? '(an argument)' : ''}
<span class="u-muted">· ${ago(l.created_at)}</span>${l.note ? `<br><span class="u-muted">Reason: ${esc(l.note)}</span>` : ''}</div></li>`).join('')
    : '<li class="c-log__item"><span></span><span class="u-muted">No moderation action yet.</span></li>';
}

async function renderQueue() {
  const items = await api.modQueue();
  document.querySelector('[data-mod-queue]').innerHTML = items.length
    ? items.map((q) => `<li class="c-mod-item" data-hidden="${q.hidden}" data-type="${q.target_type}" data-id="${esc(q.target_id)}" data-author="${esc(q.author_id ?? '')}">
<div class="l-cluster"><span class="c-badge c-badge--con">${icon('alert')} ${q.reports} report(s)</span><span class="c-badge">${q.target_type === 'argument' ? 'Argument' : 'Debate'}</span>
${q.hidden ? '<span class="c-badge c-badge--closed">Hidden</span>' : ''}<a href="debat.html?id=${encodeURIComponent(q.debate_id)}">${esc(q.debate_title)}</a></div>
<p class="c-mod-item__content">${esc(q.content)}</p>
<p class="u-muted">By ${esc(q.author_pseudo ?? 'Hiwar team')}${q.author_banned ? ' (blocked)' : ''} · Reasons: ${esc((q.reasons ?? []).join(', ') || '—')}</p>
<div class="c-actions">
<button class="c-button c-button--small" type="button" data-do="${q.hidden ? 'restore' : 'hide'}">${q.hidden ? 'Restore' : 'Hide'}</button>
<button class="c-button c-button--small" type="button" data-do="dismiss">Dismiss reports</button>
${q.author_id ? `<button class="c-button c-button--small c-button--ghost" type="button" data-do="${q.author_banned ? 'unban' : 'ban'}">${q.author_banned ? 'Unblock author' : 'Block author'}</button>` : ''}
</div></li>`).join('')
    : '<li class="c-empty">The queue is empty. Report a post from any debate to test the flow.</li>';
}

export async function initModeration() {
  try {
    await renderLog();
    const me = await api.me();
    const join = document.querySelector('[data-mod-join]');
    const queue = document.querySelector('[data-mod-queue-section]');
    if (me?.role === 'moderator') {
      queue.hidden = false;
      await renderQueue();
    } else join.hidden = false;
    join.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.becomeModerator(e.target.elements.code.value);
        toast('You are now a moderator on this device');
        join.hidden = true;
        queue.hidden = false;
        await renderQueue();
        await renderLog();
      } catch (error) {
        toast(error.message, 'error');
      }
    });
    document.querySelector('[data-mod-refresh]').addEventListener('click', renderQueue);
    document.querySelector('[data-mod-queue]').addEventListener('click', async (e) => {
      const b = e.target.closest('[data-do]');
      if (!b) return;
      const li = b.closest('[data-type]');
      const action = b.dataset.do;
      const ban = action === 'ban' || action === 'unban';
      const note = action === 'hide' || ban ? prompt('Reason (shown in the public log):', '') ?? '' : '';
      try {
        await api.modAction(action, ban ? 'profile' : li.dataset.type, ban ? li.dataset.author : li.dataset.id, note);
        toast('Done: recorded in the public log');
        await renderQueue();
        await renderLog();
      } catch (error) {
        toast(error.message, 'error');
      }
    });
  } catch (error) {
    toast(error.message, 'error');
  }
}
