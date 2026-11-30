/** Copy buttons with visible feedback. */
const FEEDBACK_MS = 1600;

/**
 * Copies `text` and briefly relabels the button.
 * @param {HTMLButtonElement} button
 * @param {string} text
 * @param {{ t: (key: string) => string }} i18n
 */
export async function copyWithFeedback(button, text, i18n) {
  let key = 'copy.done';
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    key = 'copy.failed';
  }
  button.dataset.label ??= button.textContent;
  button.textContent = i18n.t(key);
  clearTimeout(Number(button.dataset.timer));
  button.dataset.timer = String(setTimeout(() => {
    // gone if a language change has relabelled the button in the meantime
    if (button.dataset.label === undefined) return;
    button.textContent = button.dataset.label;
    delete button.dataset.label;
  }, FEEDBACK_MS));
}
