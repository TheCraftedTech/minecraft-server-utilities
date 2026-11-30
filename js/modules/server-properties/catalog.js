/**
 * Catalog of all vanilla Java Edition server.properties keys.
 *
 * Key availability and defaults were checked against the official server jars
 * (1.7.10 – 26.3); value ranges and descriptions follow minecraft.wiki.
 *
 * Definition format:
 *   key        property name as written to the file
 *   category   one of CATEGORIES
 *   type       'bool' | 'int' | 'string' | 'enum' | 'motd' | 'secret'
 *   default    default value, always a string (as in the file)
 *   since      first release that knows the key (omitted: all offered releases)
 *   until      first release that no longer knows the key
 *   except     single releases inside the range that do not know the key
 *   min / max  bounds for 'int', as strings so that 64 bit values stay exact
 *   options    for 'enum': [{ id, value }] — `id` names the choice, `value` is written
 *   aliases    for 'enum': every spelling (any version) that means a given id
 *   allowCustom  for 'enum': namespaced values outside the list are legitimate
 *   format     extra check for strings: 'sha1' | 'uuid' | 'json' | 'url'
 *   variants   [{ since, until, ...overrides }] applied for matching releases
 */

export const CATEGORIES = ['general', 'gameplay', 'players', 'world', 'performance', 'resourcePack', 'remote', 'advanced'];

const INT_MAX = '2147483647';
const LONG_MAX = '9223372036854775807';

const bool = (key, category, def, extra = {}) => ({ key, category, type: 'bool', default: String(def), ...extra });
const int = (key, category, def, min, max, extra = {}) => ({
  key, category, type: 'int', default: String(def), min: String(min), max: String(max), ...extra,
});
const text = (key, category, def = '', extra = {}) => ({ key, category, type: 'string', default: def, ...extra });
const secret = (key, category, extra = {}) => ({ key, category, type: 'secret', default: '', ...extra });

/** Builds enum options from `{ id: writtenValue }`. */
const options = (map) => Object.entries(map).map(([id, value]) => ({ id, value }));
const named = (ids) => ids.map((id) => ({ id, value: id }));
/** Numeric choices with a fixed meaning, shown as a dropdown. */
const levels = (key, category, def, values, extra = {}) => ({
  key, category, type: 'enum', default: String(def), options: values.map((value) => ({ id: value, value })), ...extra,
});
const numbered = (ids) => ids.map((id, index) => ({ id, value: String(index) }));

const GAMEMODES = ['survival', 'creative', 'adventure', 'spectator'];
const DIFFICULTIES = ['peaceful', 'easy', 'normal', 'hard'];
const numericAliases = (ids) => Object.fromEntries(ids.map((id, index) => [id, [id, String(index)]]));

const LEVEL_TYPE_ALIASES = {
  normal: ['default', 'minecraft:normal', 'normal'],
  flat: ['flat', 'minecraft:flat'],
  large_biomes: ['largebiomes', 'large_biomes', 'minecraft:large_biomes'],
  amplified: ['amplified', 'minecraft:amplified'],
  single_biome_surface: ['single_biome_surface', 'minecraft:single_biome_surface'],
  customized: ['customized'],
  buffet: ['buffet'],
};
const UPPERCASE_LEVEL_TYPES = { normal: 'DEFAULT', flat: 'FLAT', large_biomes: 'LARGEBIOMES', amplified: 'AMPLIFIED' };
const CAMEL_LEVEL_TYPES = { normal: 'default', flat: 'flat', large_biomes: 'largeBiomes', amplified: 'amplified' };

export const PROPERTIES = [
  // ── General ──────────────────────────────────────────────────────────────
  { key: 'motd', category: 'general', type: 'motd', default: 'A Minecraft Server' },
  int('max-players', 'general', 20, 0, INT_MAX),
  int('server-port', 'general', 25565, 1, 65534),
  text('server-ip', 'general'),
  bool('enable-status', 'general', true, { since: '1.16' }),
  bool('hide-online-players', 'general', false, { since: '1.18' }),
  text('bug-report-link', 'general', '', { since: '1.21', format: 'url' }),
  bool('enable-code-of-conduct', 'general', false, { since: '1.21.9' }),

  // ── Gameplay ─────────────────────────────────────────────────────────────
  {
    key: 'gamemode',
    category: 'gameplay',
    type: 'enum',
    default: 'survival',
    options: named(GAMEMODES),
    aliases: numericAliases(GAMEMODES),
    variants: [
      { until: '1.8', default: '0', options: numbered(GAMEMODES.slice(0, 3)) },
      { since: '1.8', until: '1.14', default: '0', options: numbered(GAMEMODES) },
    ],
  },
  bool('force-gamemode', 'gameplay', false),
  {
    key: 'difficulty',
    category: 'gameplay',
    type: 'enum',
    default: 'easy',
    options: named(DIFFICULTIES),
    aliases: numericAliases(DIFFICULTIES),
    variants: [{ until: '1.14', default: '1', options: numbered(DIFFICULTIES) }],
  },
  bool('hardcore', 'gameplay', false),
  bool('pvp', 'gameplay', true, { until: '1.21.9' }),
  bool('allow-flight', 'gameplay', false),
  bool('allow-nether', 'gameplay', true, { until: '1.21.9' }),
  bool('enable-command-block', 'gameplay', false, { until: '1.21.9' }),
  bool('spawn-monsters', 'gameplay', true, { until: '1.21.9' }),
  bool('spawn-animals', 'gameplay', true, { until: '1.21.2' }),
  bool('spawn-npcs', 'gameplay', true, { until: '1.21.2' }),
  bool('announce-player-achievements', 'gameplay', true, { until: '1.12' }),
  int('spawn-protection', 'gameplay', 16, 0, INT_MAX),

  // ── Players & access ─────────────────────────────────────────────────────
  bool('online-mode', 'players', true),
  bool('white-list', 'players', false, { variants: [{ since: '26.3', default: 'true' }] }),
  bool('enforce-whitelist', 'players', false, { since: '1.13' }),
  bool('enforce-secure-profile', 'players', true, {
    since: '1.19',
    variants: [{ until: '1.19.1', default: 'false' }],
  }),
  bool('previews-chat', 'players', false, { since: '1.19', until: '1.19.3' }),
  levels('op-permission-level', 'players', 4, ['0', '1', '2', '3', '4']),
  levels('function-permission-level', 'players', 2, ['1', '2', '3', '4'], { since: '1.14.4' }),
  int('player-idle-timeout', 'players', 0, 0, INT_MAX),
  bool('prevent-proxy-connections', 'players', false, { since: '1.11' }),
  bool('accepts-transfers', 'players', false, { since: '1.20.5' }),
  bool('log-ips', 'players', true, { since: '1.20.2' }),
  int('chat-spam-threshold-seconds', 'players', 10, 0, INT_MAX, { since: '26.2' }),
  int('command-spam-threshold-seconds', 'players', 10, 0, INT_MAX, { since: '26.2' }),

  // ── World ────────────────────────────────────────────────────────────────
  text('level-name', 'world', 'world'),
  text('level-seed', 'world'),
  {
    key: 'level-type',
    category: 'world',
    type: 'enum',
    default: 'minecraft:normal',
    options: options({
      normal: 'minecraft:normal',
      flat: 'minecraft:flat',
      large_biomes: 'minecraft:large_biomes',
      amplified: 'minecraft:amplified',
      single_biome_surface: 'minecraft:single_biome_surface',
    }),
    aliases: LEVEL_TYPE_ALIASES,
    allowCustom: true,
    variants: [
      { until: '1.8', default: 'DEFAULT', options: options(UPPERCASE_LEVEL_TYPES), allowCustom: false },
      {
        since: '1.8',
        until: '1.13',
        default: 'DEFAULT',
        options: options({ ...UPPERCASE_LEVEL_TYPES, customized: 'CUSTOMIZED' }),
        allowCustom: false,
      },
      {
        since: '1.13',
        until: '1.14',
        default: 'DEFAULT',
        options: options({ ...UPPERCASE_LEVEL_TYPES, buffet: 'BUFFET' }),
        allowCustom: false,
      },
      {
        since: '1.14',
        until: '1.16',
        default: 'default',
        options: options({ ...CAMEL_LEVEL_TYPES, buffet: 'buffet' }),
        allowCustom: false,
      },
      { since: '1.16', until: '1.19', default: 'default', options: options(CAMEL_LEVEL_TYPES) },
    ],
  },
  text('generator-settings', 'world', '{}', {
    format: 'json',
    variants: [{ until: '1.18.2', default: '', format: undefined }],
  }),
  bool('generate-structures', 'world', true),
  int('max-world-size', 'world', 29999984, 1, 29999984, { since: '1.8' }),
  int('max-build-height', 'world', 256, 64, 256, { until: '1.17' }),
  text('initial-enabled-packs', 'world', 'vanilla', { since: '1.19.3' }),
  text('initial-disabled-packs', 'world', '', { since: '1.19.3' }),

  // ── Performance ──────────────────────────────────────────────────────────
  int('view-distance', 'performance', 10, 3, 32),
  int('simulation-distance', 'performance', 10, 3, 32, { since: '1.18' }),
  int('entity-broadcast-range-percentage', 'performance', 100, 10, 1000, { since: '1.16' }),
  int('network-compression-threshold', 'performance', 256, -1, INT_MAX, { since: '1.8' }),
  int('max-tick-time', 'performance', 60000, -1, LONG_MAX, { since: '1.8' }),
  int('max-chained-neighbor-updates', 'performance', 1000000, -INT_MAX, INT_MAX, { since: '1.19' }),
  int('pause-when-empty-seconds', 'performance', 60, -INT_MAX, INT_MAX, { since: '1.21.2' }),
  int('rate-limit', 'performance', 0, 0, INT_MAX, { since: '1.16.2' }),
  bool('sync-chunk-writes', 'performance', true, { since: '1.16' }),
  {
    key: 'region-file-compression',
    category: 'performance',
    type: 'enum',
    default: 'deflate',
    since: '1.20.5',
    options: named(['deflate', 'lz4', 'none']),
  },
  bool('use-native-transport', 'performance', true, { since: '1.8.1' }),

  // ── Resource pack ────────────────────────────────────────────────────────
  text('resource-pack', 'resourcePack', '', { format: 'url' }),
  text('resource-pack-hash', 'resourcePack', '', { since: '1.8', until: '1.9', format: 'sha1' }),
  text('resource-pack-sha1', 'resourcePack', '', { since: '1.9', format: 'sha1' }),
  text('resource-pack-id', 'resourcePack', '', { since: '1.20.3', format: 'uuid' }),
  bool('require-resource-pack', 'resourcePack', false, { since: '1.17' }),
  text('resource-pack-prompt', 'resourcePack', '', { since: '1.17' }),

  // ── Remote access & monitoring ───────────────────────────────────────────
  bool('enable-query', 'remote', false),
  int('query.port', 'remote', 25565, 1, 65534),
  bool('enable-rcon', 'remote', false),
  int('rcon.port', 'remote', 25575, 1, 65534),
  secret('rcon.password', 'remote'),
  bool('broadcast-rcon-to-ops', 'remote', true, { except: ['1.8'] }),
  bool('broadcast-console-to-ops', 'remote', true, { since: '1.8.4' }),
  bool('enable-jmx-monitoring', 'remote', false, { since: '1.16' }),
  bool('management-server-enabled', 'remote', false, { since: '1.21.9' }),
  text('management-server-host', 'remote', 'localhost', { since: '1.21.9' }),
  int('management-server-port', 'remote', 0, 0, 65535, { since: '1.21.9' }),
  secret('management-server-secret', 'remote', { since: '1.21.9' }),
  bool('management-server-tls-enabled', 'remote', true, { since: '1.21.9' }),
  text('management-server-tls-keystore', 'remote', '', { since: '1.21.9' }),
  secret('management-server-tls-keystore-password', 'remote', { since: '1.21.9' }),
  text('management-server-allowed-origins', 'remote', '', { since: '1.21.11' }),
  int('status-heartbeat-interval', 'remote', 0, 0, INT_MAX, { since: '1.21.9' }),

  // ── Advanced ─────────────────────────────────────────────────────────────
  bool('snooper-enabled', 'advanced', true, { until: '1.18' }),
  text('text-filtering-config', 'advanced', '', { since: '1.16.4' }),
  levels('text-filtering-version', 'advanced', 0, ['0', '1'], { since: '1.21.2' }),
];
