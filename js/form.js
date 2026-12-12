/*
 * How it works: the "Start a debate" form keeps native validation (required,
 * minlength, pattern, type="url") but drives it with novalidate so English messages
 * appear under each field, linked with aria-describedby; invalid fields get
 * aria-invalid and focus moves to the first error. A valid submit calls
 * api.createDebate() and opens the new debate.
 */
import { api } from './api.js';
import { getIdentity } from './identity.js';
import { announce, toast } from './a11y.js';

const MESSAGES = {
  title: { valueMissing: 'Write your motion.', tooShort: 'At least 10 characters.', patternMismatch: 'A motion ends with “?”.' },
  theme: { valueMissing: 'Choose a theme.' },
  side: { valueMissing: 'Choose For or Against.' },
  argument: { valueMissing: 'Write your opening argument.', tooShort: 'At least 80 characters.' },
  source: { typeMismatch: 'The source must be a full address starting with https://.' },
  consent: { valueMissing: 'Please accept the charter.' },
};

function check(field, form) {
  const valid = field.checkValidity();
  const v = field.validity;
  const m = MESSAGES[field.name] ?? {};
  const key = ['valueMissing', 'tooShort', 'patternMismatch', 'typeMismatch'].find((k) => v[k]);
  form.querySelectorAll(`[name="${field.name}"]`).forEach((el) => el.setAttribute('aria-invalid', String(!valid)));
  const error = form.querySelector(`#${field.name}-error`);
  if (error) error.textContent = valid ? '' : (m[key] ?? field.validationMessage);
  field.toggleAttribute('data-valid', valid && !['radio', 'checkbox'].includes(field.type) && field.value !== '');
  return valid;
}

export function initForm() {
  const form = document.querySelector('[data-proposal-form]');
  if (!form) return;
  const status = form.querySelector('[data-form-status]');
  const counter = form.querySelector('[data-char-count]');
  const fields = [...form.querySelectorAll('input, select, textarea')].filter((el) => el.name);
  form.querySelector('[data-identity-note] span').firstChild.textContent = `You will post as “${getIdentity().pseudo}”. `;
  const count = () => {
    const n = form.elements.argument.value.trim().length;
    counter.textContent = n < 80 ? `${n} / 80 characters minimum` : `${n} characters ✓`;
  };
  form.elements.argument.addEventListener('input', count);
  count();
  for (const f of fields) {
    f.addEventListener('blur', () => f.value && check(f, form));
    f.addEventListener('input', () => f.getAttribute('aria-invalid') === 'true' && check(f, form));
    f.addEventListener('change', () => ['radio', 'checkbox'].includes(f.type) && check(f, form));
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const invalid = fields.filter((f) => !check(f, form));
    if (invalid.length) {
      status.dataset.tone = 'error';
      status.textContent = `${new Set(invalid.map((f) => f.name)).size} field(s) to fix.`;
      invalid[0].focus();
      return;
    }
    const d = Object.fromEntries(new FormData(form));
    try {
      const id = await api.createDebate({ title: d.title, context: d.context, theme: d.theme, side: d.side, body: d.argument, source: d.source, sensitive: d.sensitive === 'on' });
      announce('Debate published');
      toast('Debate published!');
      location.href = `debat.html?id=${encodeURIComponent(id)}`;
    } catch (error) {
      status.dataset.tone = 'error';
      status.textContent = error.message;
      status.focus?.();
    }
  });
}
