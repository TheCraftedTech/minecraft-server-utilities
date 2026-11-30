/**
 * Reading and writing the Java `.properties` format, following
 * java.util.Properties#load / #store.
 */

/** Decodes file bytes the way the server does: UTF-8, falling back to ISO-8859-1. */
export function decodeBytes(bytes) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    // TextDecoder('iso-8859-1') is really windows-1252, so map the bytes directly.
    return Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  }
}

const SIMPLE_ESCAPES = { t: '\t', n: '\n', r: '\r', f: '\f' };

function unescape(source) {
  return source.replace(/\\(u[0-9a-fA-F]{4}|[\s\S])/g, (_, sequence) => {
    if (sequence.length > 1) return String.fromCharCode(parseInt(sequence.slice(1), 16));
    return SIMPLE_ESCAPES[sequence] ?? sequence;
  });
}

/** Joins physical lines that end in an unescaped backslash and drops comments. */
function logicalLines(text) {
  const lines = [];
  let pending = null;
  for (const physical of text.replace(/^﻿/, '').split(/\r\n|\r|\n/)) {
    const line = physical.replace(/^[ \t\f]+/, '');
    if (pending === null && (line === '' || line.startsWith('#') || line.startsWith('!'))) continue;
    const trailingBackslashes = line.length - line.replace(/\\+$/, '').length;
    if (trailingBackslashes % 2 === 1) {
      pending = (pending ?? '') + line.slice(0, -1);
    } else {
      lines.push((pending ?? '') + line);
      pending = null;
    }
  }
  if (pending !== null) lines.push(pending);
  return lines;
}

/**
 * @param {string} text file content
 * @returns {Map<string, string>} key/value pairs in file order; later duplicates win
 */
export function parseProperties(text) {
  const result = new Map();
  for (const line of logicalLines(text)) {
    // key: up to the first unescaped '=', ':' or whitespace
    const [, key, value] = line.match(/^((?:\\[\s\S]|[^\\=: \t\f])*)[ \t\f]*[=:]?[ \t\f]*([\s\S]*)$/) ?? [null, line, ''];
    result.set(unescape(key), unescape(value));
  }
  return result;
}

const WRITE_ESCAPES = { '\t': '\\t', '\n': '\\n', '\r': '\\r', '\f': '\\f', '\\': '\\\\', '=': '\\=', ':': '\\:', '#': '\\#', '!': '\\!' };

/**
 * Non ASCII characters are written as \uXXXX. Every server version reads that
 * correctly, including those before 1.20 which expect ISO-8859-1.
 */
function escape(source, isKey) {
  let out = '';
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    const code = source.charCodeAt(i);
    if (char === ' ') out += isKey || i === 0 ? '\\ ' : ' ';
    else if (Object.hasOwn(WRITE_ESCAPES, char)) out += WRITE_ESCAPES[char];
    else if (code < 0x20 || code > 0x7e) out += `\\u${code.toString(16).toUpperCase().padStart(4, '0')}`;
    else out += char;
  }
  return out;
}

/** One `key=value` line, escaped for the file. */
export const propertyLine = (key, value) => `${escape(key, true)}=${escape(value, false)}`;

/**
 * @param {Iterable<[string, string]>} entries
 * @param {{ date?: Date }} [options]
 * @returns {string} file content with LF line endings
 */
export function serializeProperties(entries, { date = new Date() } = {}) {
  const lines = ['#Minecraft server properties', `#${date.toUTCString()}`];
  for (const [key, value] of entries) lines.push(propertyLine(key, value));
  return `${lines.join('\n')}\n`;
}
