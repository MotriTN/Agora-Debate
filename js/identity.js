/*
 * How it works: Hiwar has no accounts. On the first visit, the device creates an
 * identity: an id (UUID), a random 64-character secret, a generated username
 * ("Olive Sage 42") and an avatar hue, all kept in localStorage. The server only
 * stores the secret's hash: the secret alone proves that posts come from this
 * device. Clearing the site's data = starting over with a new identity.
 */
import { load, save } from './storage.js';

const ADJECTIVES = ['Wise', 'Swift', 'Calm', 'Lucid', 'Bold', 'Subtle', 'Frank', 'Curious', 'Serene', 'Clever',
  'Precise', 'Agile', 'Steady', 'Poised', 'Bright', 'Loyal', 'Deft', 'Ardent', 'Fair', 'Patient'];
const NOUNS = ['Jasmine', 'Olive', 'Medina', 'Carthage', 'Sirocco', 'Falcon', 'Palm', 'Oasis', 'Coral', 'Dune',
  'Mosaic', 'Lantern', 'Fig', 'Pomegranate', 'Atlas', 'Djerba', 'Zitouna', 'Kairouan', 'Chott', 'Bougainvillea'];

const pick = (list) => list[crypto.getRandomValues(new Uint32Array(1))[0] % list.length];

export function generatePseudo() {
  return `${pick(ADJECTIVES)} ${pick(NOUNS)} ${10 + (crypto.getRandomValues(new Uint8Array(1))[0] % 90)}`;
}

export function getIdentity() {
  let id = load('identity');
  if (!id?.id || !id?.secret) {
    id = {
      id: crypto.randomUUID(),
      secret: crypto.randomUUID().replaceAll('-', '') + crypto.randomUUID().replaceAll('-', ''),
      pseudo: generatePseudo(),
      hue: crypto.getRandomValues(new Uint16Array(1))[0] % 360,
      registered: false,
    };
    save('identity', id);
  }
  return id;
}

export function updateIdentity(patch) {
  const next = { ...getIdentity(), ...patch };
  save('identity', next);
  return next;
}

/** Initials avatar; the pseudonym is always written next to it, so it is decorative. */
export function avatar(pseudo = '?', hue = 20, size = 'md') {
  const initials = pseudo.split(/\s+/).slice(0, 2).map((w) => w[0] ?? '').join('').toUpperCase();
  return `<span class="c-avatar c-avatar--${size}" style="--hue: ${Number(hue) || 0}" aria-hidden="true">${initials}</span>`;
}
