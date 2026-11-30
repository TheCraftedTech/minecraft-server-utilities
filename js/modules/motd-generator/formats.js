/** The spellings in which a finished MOTD is needed. Free of DOM access. */
import { propertyLine } from '../server-properties/format.js';

const oneLine = (motd) => motd.replaceAll('\n', '\\n');

export const motdFormats = (motd) => ({
  /** Ready to paste into server.properties. */
  properties: propertyLine('motd', motd),
  /** For panels and tools that take § directly. */
  section: oneLine(motd),
  /** Many server plugins write § as &. */
  ampersand: oneLine(motd.replace(/§(?=[0-9a-fk-or])/gi, '&')),
});
