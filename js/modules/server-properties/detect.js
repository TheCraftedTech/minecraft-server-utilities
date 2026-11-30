/**
 * Guesses the Minecraft version an imported server.properties was written by.
 *
 * Each release gets a penalty for everything in the file that does not suit it;
 * the lowest penalty wins.
 */
import { getAvailability, getSchema, isKnownKey, normalizeValue } from './schema.js';
import { VERSIONS } from './versions.js';

/** A server writes (nearly) every key, so files this large can be judged by what they lack. */
const COMPLETE_FILE_KEYS = 20;

const PENALTY = {
  future: 3, // a server cannot write keys that did not exist yet
  removed: 1, // but obsolete keys often linger after an upgrade
  spelling: 2, // e.g. gamemode=1 versus gamemode=creative
  missing: 1,
};

function penaltyFor(version, entries, complete) {
  const definitions = new Map(getSchema(version).map((definition) => [definition.key, definition]));
  let penalty = 0;
  for (const [key, raw] of entries) {
    if (!isKnownKey(key)) continue;
    const definition = definitions.get(key);
    if (!definition) penalty += PENALTY[getAvailability(key, version)];
    // normalizeValue only changes values it recognises as another spelling
    else if (definition.type === 'enum' && normalizeValue(definition, raw) !== raw) penalty += PENALTY.spelling;
  }
  if (complete) {
    for (const key of definitions.keys()) if (!entries.has(key)) penalty += PENALTY.missing;
  }
  return penalty;
}

/**
 * @param {Map<string, string>} entries parsed file
 * @param {string} preferred version to keep if it fits as well as any other
 * @returns {{ version: string, oldest: string, newest: string, complete: boolean }}
 *          `oldest` / `newest` span the releases that fit equally well
 */
export function detectVersion(entries, preferred) {
  const complete = [...entries.keys()].filter(isKnownKey).length >= COMPLETE_FILE_KEYS;
  const penalties = VERSIONS.map((version) => penaltyFor(version, entries, complete));
  const best = Math.min(...penalties);
  const candidates = VERSIONS.filter((_, index) => penalties[index] === best);
  return {
    version: candidates.includes(preferred) ? preferred : candidates[candidates.length - 1],
    oldest: candidates[0],
    newest: candidates[candidates.length - 1],
    complete,
  };
}
