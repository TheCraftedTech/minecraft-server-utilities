/** Tiny translation service. Dictionaries are nested objects, one per language. */
const STORAGE_KEY = 'mc-server-utilities.language';

function readStored() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // storage blocked
  }
}

/**
 * @param {Record<string, object>} dictionaries
 * @param {{ initial?: string, fallback?: string }} [options] `initial` wins over the
 *        stored choice and the browser language, e.g. for a language specific URL
 */
export function createI18n(dictionaries, { initial, fallback = 'en' } = {}) {
  const preferred = initial ?? readStored() ?? navigator.language.slice(0, 2);
  let language = Object.hasOwn(dictionaries, preferred) ? preferred : fallback;
  const listeners = new Set();

  function remember() {
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // not persisted, still applies to this page
    }
  }

  return {
    /** Stores the active language as the visitor's choice. */
    remember,
    get language() { return language; },
    languages: Object.keys(dictionaries),
    /** The active dictionary, for lookups with keys that contain dots. */
    get dictionary() { return dictionaries[language]; },
    /** Translates a dot separated key and fills `{placeholders}`. */
    t(key, params = {}) {
      const text = key.split('.').reduce((node, part) => node?.[part], dictionaries[language]);
      if (typeof text !== 'string') return key;
      return text.replace(/\{(\w+)\}/g, (match, name) => (Object.hasOwn(params, name) ? params[name] : match));
    },
    setLanguage(next) {
      if (next === language || !Object.hasOwn(dictionaries, next)) return;
      language = next;
      remember();
      listeners.forEach((listener) => listener(next));
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
