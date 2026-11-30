/* Classic script on purpose: it must also run when the page is opened from disk. */
if (location.protocol === 'file:') {
  document.getElementById('boot-message').textContent =
    'Bitte über einen Webserver öffnen, z. B. "python -m http.server", dann http://localhost:8000. ' +
    '/ Please open this page through a web server (see README.md).';
}
