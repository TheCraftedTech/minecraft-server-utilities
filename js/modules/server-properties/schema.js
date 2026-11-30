/** Version aware access to the property catalog: resolving, normalising, validating. */
import { compareVersions, isInRange } from '../../core/version.js';
import { PROPERTIES } from './catalog.js';

const BY_KEY = new Map(PROPERTIES.map((property) => [property.key, property]));

export const isKnownKey = (key) => BY_KEY.has(key);

function isAvailable(property, version) {
  return isInRange(version, property) && !property.except?.includes(version);
}

/**
 * Why a known key is (not) part of a version.
 * @returns {'supported' | 'future' | 'removed'}
 */
export function getAvailability(key, version) {
  const property = BY_KEY.get(key);
  if (isAvailable(property, version)) return 'supported';
  return property.until && compareVersions(version, property.until) >= 0 ? 'removed' : 'future';
}

/** Merges the variants matching `version` into the base definition. */
function resolve(property, version) {
  const { variants = [], since, until, except, ...base } = property;
  for (const variant of variants) {
    if (!isInRange(version, variant)) continue;
    const { since: _since, until: _until, ...overrides } = variant;
    Object.assign(base, overrides);
  }
  return base;
}

/** All property definitions supported by `version`, in catalog order. */
export function getSchema(version) {
  return PROPERTIES.filter((property) => isAvailable(property, version)).map((property) => resolve(property, version));
}

/**
 * Rewrites a value into the spelling the resolved definition expects, e.g.
 * gamemode "creative" becomes "1" before 1.14. Unrecognised values are returned
 * unchanged so that nothing a user imported gets lost.
 */
export function normalizeValue(definition, raw) {
  if (definition.type === 'bool') {
    const lower = raw.trim().toLowerCase();
    return lower === 'true' || lower === 'false' ? lower : raw;
  }
  if (definition.type === 'int') {
    return /^\s*[+-]?\d+\s*$/.test(raw) ? raw.trim() : raw;
  }
  if (definition.type === 'enum') {
    const needle = raw.trim().toLowerCase();
    const exact = definition.options.find((option) => option.value.toLowerCase() === needle);
    if (exact) return exact.value;
    const match = definition.options.find((option) =>
      definition.aliases?.[option.id]?.some((alias) => alias.toLowerCase() === needle));
    return match ? match.value : raw;
  }
  return raw;
}

const FORMATS = {
  sha1: (value) => /^[0-9a-fA-F]{40}$/.test(value),
  uuid: (value) => /^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$/.test(value),
  url: (value) => /^https?:\/\/\S+$/i.test(value),
  json: (value) => {
    try {
      const parsed = JSON.parse(value);
      return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed);
    } catch {
      return false;
    }
  },
};

const error = (code, params = {}) => ({ level: 'error', code, params });
const warning = (code, params = {}) => ({ level: 'warning', code, params });

/**
 * Checks a single (normalised) value.
 * @returns {null | { level: 'error' | 'warning', code: string, params: object }}
 */
export function validateValue(definition, value) {
  switch (definition.type) {
    case 'bool':
      return value === 'true' || value === 'false' ? null : error('bool', { value });
    case 'int': {
      if (!/^[+-]?\d+$/.test(value)) return error('int', { value });
      const number = BigInt(value);
      if (number < BigInt(definition.min) || number > BigInt(definition.max)) {
        return error('range', { value, min: definition.min, max: definition.max });
      }
      return null;
    }
    case 'enum': {
      if (definition.options.some((option) => option.value === value)) return null;
      if (definition.allowCustom && /^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(value)) return warning('custom', { value });
      return error('option', { value });
    }
    default:
      if (value === '' || !definition.format) return null;
      return FORMATS[definition.format](value) ? null : warning(definition.format);
  }
}

/**
 * Hints that depend on more than one property.
 * @param {(key: string) => string | undefined} get effective value, undefined if unsupported
 * @returns {Map<string, { level: 'warning', code: string, params: object }>}
 */
export function crossChecks(get) {
  const hints = new Map();
  if (get('online-mode') === 'false') hints.set('online-mode', warning('offlineMode'));
  if (get('enable-rcon') === 'true' && get('rcon.password') === '') hints.set('rcon.password', warning('rconPassword'));
  if (
    get('management-server-enabled') === 'true' &&
    get('management-server-tls-enabled') === 'true' &&
    get('management-server-tls-keystore') === ''
  ) {
    hints.set('management-server-tls-keystore', warning('tlsKeystore'));
  }
  return hints;
}
