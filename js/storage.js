/*
 * How it works: a small safe wrapper around localStorage. The browser may refuse
 * access (private browsing, full quota), so every call is wrapped in try/catch and
 * returns a default instead of crashing the page. Data is stored as JSON under
 * keys prefixed "hiwar:".
 */
const PREFIX = 'hiwar:';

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
