/*
 * Comment ça marche : le vote Pour/Contre est enregistré uniquement sur l'appareil
 * (localStorage, clé « votes » = { idMotion: "pro" | "con" }). Cliquer sur le camp
 * déjà choisi retire le vote. La jauge est recalculée en ajoutant ce vote local aux
 * votes de départ du JSON, et le changement est annoncé aux lecteurs d'écran.
 */
import { load, save } from './storage.js';
import { meterHTML } from './render.js';
import { announce } from './a11y.js';

export function initVote(motion) {
  const box = document.querySelector('[data-vote]');
  if (!box || !motion) return;
  const buttons = [...box.querySelectorAll('[data-vote-side]')];
  const status = box.querySelector('[data-vote-status]');
  const meterSlot = document.querySelector('[data-detail-meter]');

  const refresh = () => {
    const side = load('votes', {})[motion.id] ?? null;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.voteSide === side)));
    const extra = { pro: side === 'pro' ? 1 : 0, con: side === 'con' ? 1 : 0 };
    meterSlot.innerHTML = meterHTML(motion, extra);
    status.textContent = side
      ? `Vous avez voté ${side === 'pro' ? 'Pour' : 'Contre'}. Recliquez pour retirer votre vote.`
      : 'Votre vote reste sur cet appareil.';
    return side;
  };

  if (motion.status === 'clos') {
    buttons.forEach((b) => b.setAttribute('aria-disabled', 'true'));
    status.textContent = 'Ce débat est clos : les votes sont figés.';
    return;
  }

  buttons.forEach((button) =>
    button.addEventListener('click', () => {
      const votes = load('votes', {});
      votes[motion.id] = votes[motion.id] === button.dataset.voteSide ? undefined : button.dataset.voteSide;
      save('votes', votes);
      const side = refresh();
      announce(side ? `Vote ${side === 'pro' ? 'Pour' : 'Contre'} enregistré` : 'Vote retiré');
    }),
  );
  refresh();
}
