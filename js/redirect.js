/*
 * Root address only: forwards to the visitor's language. The stored choice wins,
 * then the browser language; English otherwise. Without scripts the page's own
 * links work.
 */
(() => {
  let stored = null;
  try {
    stored = localStorage.getItem('mc-server-utilities.language');
  } catch {
    // storage blocked
  }
  const preferred = stored ?? navigator.language.slice(0, 2);
  const language = preferred === 'de' ? 'de' : 'en';
  // replace(), so that "back" does not bounce through this page again
  location.replace(new URL(`${language}/${location.search}${location.hash}`, new URL('.', location.href)));
})();
