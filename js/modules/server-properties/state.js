/**
 * Editing state of one server.properties document. Free of any DOM access.
 *
 * Only explicit values (imported or edited) are stored. Everything else follows
 * the default of the selected version, so switching versions updates untouched
 * fields while user input survives — even for keys the new version hides.
 */
import { LATEST_VERSION } from './versions.js';
import { crossChecks, getSchema, isKnownKey, normalizeValue, validateValue } from './schema.js';

export function createState(initialVersion = LATEST_VERSION) {
  let version = initialVersion;
  let schema = getSchema(version);
  let definitions = new Map(schema.map((definition) => [definition.key, definition]));
  const values = new Map(); // explicit values, raw
  const inclusion = new Map(); // user choice for preserved entries
  let fileName = null; // set after an import
  let dirty = false;
  const listeners = new Set();

  const emit = (change) => listeners.forEach((listener) => listener(change));

  /** Effective value of a supported key, `undefined` for unsupported ones. */
  function get(key) {
    const definition = definitions.get(key);
    if (!definition) return undefined;
    return values.has(key) ? normalizeValue(definition, values.get(key)) : definition.default;
  }

  /** Explicit entries that do not map to a field of the current version. */
  function preserved() {
    return [...values]
      .filter(([key]) => !definitions.has(key))
      .map(([key, value]) => {
        const reason = isKnownKey(key) ? 'unsupported' : 'unknown';
        // Unknown keys may belong to server software such as forks: keep them by default.
        return { key, value, reason, included: inclusion.get(key) ?? reason === 'unknown' };
      });
  }

  /** @returns {Map<string, object>} at most one issue per key */
  function issues() {
    const result = crossChecks(get);
    for (const definition of schema) {
      const issue = validateValue(definition, get(definition.key));
      if (issue) result.set(definition.key, issue);
    }
    return result;
  }

  /** Entries of the exported file, sorted by key. */
  function exportEntries() {
    const entries = schema.map((definition) => [definition.key, get(definition.key)]);
    for (const entry of preserved()) if (entry.included) entries.push([entry.key, entry.value]);
    return entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  }

  function selectVersion(next) {
    version = next;
    schema = getSchema(version);
    definitions = new Map(schema.map((definition) => [definition.key, definition]));
  }

  function replaceDocument(entries, name, targetVersion = version) {
    selectVersion(targetVersion);
    values.clear();
    inclusion.clear();
    for (const [key, value] of entries) values.set(key, value);
    fileName = name;
    dirty = false;
    emit({ type: 'document' });
  }

  return {
    get version() { return version; },
    get schema() { return schema; },
    get fileName() { return fileName; },
    get dirty() { return dirty; },
    get,
    preserved,
    issues,
    exportEntries,

    setVersion(next) {
      if (next === version) return;
      const previous = version;
      const before = new Set(definitions.keys());
      selectVersion(next);
      emit({
        type: 'version',
        previous,
        added: schema.map((definition) => definition.key).filter((key) => !before.has(key)),
        removed: [...before].filter((key) => !definitions.has(key)),
      });
    },
    set(key, value) {
      values.set(key, value);
      dirty = true;
      emit({ type: 'value', key });
    },
    setIncluded(key, included) {
      inclusion.set(key, included);
      dirty = true;
      emit({ type: 'inclusion', key });
    },
    createNew: () => replaceDocument([], null),
    /** Replaces the document and, in the same step, may switch the version. */
    load: (entries, name, targetVersion) => replaceDocument(entries, name, targetVersion),
    markSaved() { dirty = false; },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
