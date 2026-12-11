/*
 * Comment ça marche : petit « coffre » autour de localStorage. Le navigateur peut
 * refuser l'accès (navigation privée, quota plein) ; chaque appel est donc entouré
 * d'un try/catch et renvoie une valeur par défaut au lieu de faire planter la page.
 * Les données sont stockées en JSON sous une clé préfixée « agora: ».
 */
const PREFIX = 'agora:';

export function load(key, fallback = null) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Append an item to a stored list, keeping only the newest `max` entries. */
export function push(key, item, max = 20) {
  const list = load(key, []);
  list.unshift(item);
  save(key, list.slice(0, max));
  return list.slice(0, max);
}
