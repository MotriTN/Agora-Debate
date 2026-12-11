/*
 * Comment ça marche : le formulaire garde la validation native du navigateur
 * (required, minlength, type="email"…) mais on la pilote nous-mêmes (novalidate)
 * pour afficher des messages en français sous chaque champ. Chaque champ invalide
 * reçoit aria-invalid="true" et son message est relié par aria-describedby ; un
 * statut général est annoncé (role="status") et le focus va au premier champ en
 * erreur. Un champ valide déjà touché reçoit data-valid (coche verte animée).
 * À l'envoi valide, l'argument est sauvegardé en localStorage et un <dialog> confirme.
 */
import { push } from './storage.js';
import { announce } from './a11y.js';

const MESSAGES = {
  nom: { valueMissing: 'Indiquez un pseudonyme.', tooShort: 'Le pseudonyme doit faire au moins 2 caractères.' },
  email: { valueMissing: 'Indiquez votre email.', typeMismatch: 'Cet email ne semble pas valide (ex. nom@exemple.tn).' },
  motion: { valueMissing: 'Choisissez une motion.' },
  camp: { valueMissing: 'Choisissez Pour ou Contre.' },
  argument: { valueMissing: 'Rédigez votre argument.', tooShort: 'Encore un effort : au moins 80 caractères.' },
  source: { typeMismatch: 'La source doit être une adresse complète commençant par https://.' },
  consentement: { valueMissing: 'Cochez la case pour accepter les règles.' },
};

function messageFor(field) {
  const v = field.validity;
  const m = MESSAGES[field.name] ?? {};
  for (const key of ['valueMissing', 'tooShort', 'typeMismatch', 'tooLong']) if (v[key]) return m[key] ?? field.validationMessage;
  return '';
}

function check(field, form) {
  const valid = field.checkValidity();
  const error = form.querySelector(`#${field.name}-error`);
  const group = field.type === 'radio' ? [...form.querySelectorAll(`[name="${field.name}"]`)] : [field];
  group.forEach((el) => el.setAttribute('aria-invalid', String(!valid)));
  if (error) error.textContent = valid ? '' : messageFor(field);
  field.toggleAttribute('data-valid', valid && field.type !== 'radio' && field.type !== 'checkbox' && field.value !== '');
  return valid;
}

export function initForm() {
  const form = document.querySelector('[data-proposal-form]');
  if (!form) return;
  const status = form.querySelector('[data-form-status]');
  const counter = form.querySelector('[data-char-count]');
  const textarea = form.elements.argument;
  const fields = [...form.querySelectorAll('input, select, textarea')].filter((el) => el.name);

  const preset = new URLSearchParams(location.search).get('motion');
  if (preset && form.elements.motion.querySelector(`option[value="${CSS.escape(preset)}"]`)) form.elements.motion.value = preset;

  const updateCount = () => {
    const n = textarea.value.trim().length;
    counter.textContent = n < 80 ? `${n} / 80 caractères minimum` : `${n} caractères ✓`;
  };
  textarea.addEventListener('input', updateCount);
  updateCount();

  for (const field of fields) {
    field.addEventListener('blur', () => field.value && check(field, form));
    field.addEventListener('input', () => {
      if (field.getAttribute('aria-invalid') === 'true' || field.hasAttribute('data-valid')) check(field, form);
    });
    field.addEventListener('change', () => (field.type === 'radio' || field.type === 'checkbox') && check(field, form));
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const invalid = fields.filter((f) => !check(f, form));
    if (invalid.length) {
      status.dataset.tone = 'error';
      const unique = new Set(invalid.map((f) => f.name)).size;
      status.textContent = `${unique} champ${unique > 1 ? 's' : ''} à corriger avant l'envoi.`;
      invalid[0].focus();
      return;
    }
    const data = Object.fromEntries(new FormData(form));
    delete data.email; // Never stored next to the public argument.
    push('proposals', { ...data, date: new Date().toISOString() });
    status.dataset.tone = 'success';
    status.textContent = 'Argument enregistré sur cet appareil.';
    announce('Argument enregistré');
    const dialog = document.querySelector('[data-confirm-dialog]');
    const motionLabel = form.elements.motion.selectedOptions[0]?.textContent ?? '';
    dialog.querySelector('[data-confirm-text]').textContent =
      `Votre argument ${data.camp === 'pro' ? 'Pour' : 'Contre'} sur « ${motionLabel} » est enregistré sur cet appareil.`;
    dialog.showModal();
    form.reset();
    fields.forEach((f) => {
      f.removeAttribute('data-valid');
      f.removeAttribute('aria-invalid');
    });
    updateCount();
  });
}
