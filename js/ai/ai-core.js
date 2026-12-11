/*
 * Comment ça marche : boîte à outils commune à toutes les fonctions IA.
 * 1. availability() : vérifie que l'API existe ('X' in self) puis demande au
 *    navigateur si le modèle est "available", "downloadable", "downloading" ou
 *    "unavailable". Les boutons IA ne sont affichés que si ce n'est pas "unavailable".
 * 2. create() : crée la session seulement après un clic ; le paramètre monitor
 *    reçoit les événements downloadprogress pour remplir une barre <progress>.
 * 3. stream() : lit la réponse morceau par morceau et l'écrit dans une région
 *    aria-live (aria-busy="true" pendant l'écriture). Un AbortController permet
 *    au bouton Stop d'interrompre. 4. Chaque sortie reçoit la mention IA, et la
 *    session est détruite à la fin (destroy) pour libérer la mémoire.
 */
export const AI_LABEL = 'Généré par IA locale — peut contenir des erreurs';

/** Language options used for the Prompt API (French in, French out). */
export const LM_LANGS = {
  expectedInputs: [{ type: 'text', languages: ['fr', 'en'] }],
  expectedOutputs: [{ type: 'text', languages: ['fr'] }],
};

export async function availability(apiName, options = {}) {
  if (!(apiName in self)) return 'unavailable';
  try {
    return await self[apiName].availability(options);
  } catch {
    return 'unavailable';
  }
}

export const isUsable = (state) => Boolean(state) && state !== 'unavailable';

/** Prompt API availability: try with French declared, then without language hints. */
export async function languageModelOptions() {
  if (isUsable(await availability('LanguageModel', LM_LANGS))) return LM_LANGS;
  if (isUsable(await availability('LanguageModel'))) return {};
  return null;
}

/** Create a session from a user gesture, showing model download progress if needed. */
export async function create(apiName, options, progressBox, signal) {
  const bar = progressBox?.querySelector('progress');
  const session = await self[apiName].create({
    ...options,
    signal,
    monitor(monitor) {
      monitor.addEventListener('downloadprogress', (event) => {
        if (!progressBox) return;
        progressBox.hidden = event.loaded >= 1;
        bar.value = event.loaded;
      });
    },
  });
  if (progressBox) progressBox.hidden = true;
  return session;
}

/** Write a streamed answer into a live region. Chunks are appended (incremental streaming). */
export async function stream(readable, target, { onChunk } = {}) {
  target.setAttribute('aria-busy', 'true');
  let text = '';
  try {
    for await (const chunk of readable) {
      text += chunk;
      target.textContent = text;
      onChunk?.(text);
    }
  } finally {
    target.setAttribute('aria-busy', 'false');
  }
  return text;
}

/** Append the mandatory AI disclaimer under an output. */
export function label(target) {
  const p = document.createElement('p');
  p.className = 'c-ai-label';
  p.innerHTML = `<svg class="u-icon" aria-hidden="true" focusable="false"><use href="#i-ai"></use></svg> ${AI_LABEL}`;
  target.append(p);
}

/** Wire a Stop button to an AbortController for the duration of `task`. */
export async function withStop(stopButton, task) {
  const controller = new AbortController();
  const onStop = () => controller.abort(new DOMException('Arrêté par l’utilisateur', 'AbortError'));
  if (stopButton) {
    stopButton.hidden = false;
    stopButton.addEventListener('click', onStop, { once: true });
  }
  try {
    return await task(controller.signal);
  } finally {
    if (stopButton) {
      stopButton.hidden = true;
      stopButton.removeEventListener('click', onStop);
    }
  }
}

export const isAbort = (error) => error?.name === 'AbortError';

/** Tiny, safe markdown → HTML for key-point summaries (bullets and bold only). */
export function miniMarkdown(text) {
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const items = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => esc(l.replace(/^[-*•]\s*/, '')).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'));
  return `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
}
