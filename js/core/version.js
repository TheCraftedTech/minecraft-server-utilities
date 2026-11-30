/**
 * Compares Minecraft release ids such as "1.8", "1.21.11" or "26.3".
 * The year based scheme (26.x) sorts after 1.x without special handling.
 *
 * @returns {number} negative if a < b, positive if a > b, 0 if equal
 */
export function compareVersions(a, b) {
  const left = a.split('.').map(Number);
  const right = b.split('.').map(Number);
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    const diff = (left[i] ?? 0) - (right[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/** True if `since <= version < until`. Both bounds are optional. */
export function isInRange(version, { since, until } = {}) {
  if (since && compareVersions(version, since) < 0) return false;
  if (until && compareVersions(version, until) >= 0) return false;
  return true;
}
