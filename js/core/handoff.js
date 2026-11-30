/**
 * Passes small results between the tool pages. Kept in sessionStorage, so it stays
 * in this browser tab and is gone when the tab is closed.
 */
const PREFIX = 'mc-server-utilities.';

function read(key) {
  try {
    return sessionStorage.getItem(PREFIX + key);
  } catch {
    return null; // storage blocked
  }
}

function write(key, value) {
  try {
    if (value === null) sessionStorage.removeItem(PREFIX + key);
    else sessionStorage.setItem(PREFIX + key, value);
  } catch {
    // the tools still work, only without passing results on
  }
}

/** The 64×64 server icon as a PNG data URL. */
export const loadIcon = () => read('icon');
export const saveIcon = (dataUrl) => write('icon', dataUrl);

/** The MOTD last edited in the generator. */
export const loadMotd = () => read('motd');
export const saveMotd = (motd) => write('motd', motd);

/** Asks the server.properties editor to start with this MOTD. */
export const sendMotdToEditor = (motd) => write('editor-motd', motd);
export function takeMotdForEditor() {
  const motd = read('editor-motd');
  write('editor-motd', null);
  return motd;
}
