/**
 * Minimal element builder. Strings become text nodes, so imported file content is
 * never interpreted as HTML.
 *
 * Props: `class`, `onXxx` listeners, boolean/value DOM properties, everything else
 * becomes an attribute.
 */
const DOM_PROPERTIES = new Set(['value', 'checked', 'selected', 'disabled', 'hidden', 'multiple']);

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  const deferred = [];
  for (const [name, value] of Object.entries(props)) {
    if (value === undefined || value === null) continue;
    if (name.startsWith('on')) node.addEventListener(name.slice(2).toLowerCase(), value);
    else if (DOM_PROPERTIES.has(name)) deferred.push([name, value]);
    else if (value !== false) node.setAttribute(name, value === true ? '' : value);
  }
  node.append(...children.flat(Infinity).filter((child) => child !== null && child !== undefined && child !== false));
  // after the children, so that e.g. a <select> value finds its options
  for (const [name, value] of deferred) node[name] = value;
  return node;
}
