// Small helpers shared by the modules that generate the data pack.
import { snbt, raw, byte } from '../../tools/snbt.mjs';

export { snbt, raw, byte };

// Text component shorthand.
export const t = (text, color, extra = {}) => ({ text, ...(color ? { color } : {}), ...extra });

// A gold nugget drawn inline in chat / titles (26.3 "object" text component).
export const COIN = { object: 'atlas', atlas: 'minecraft:items', sprite: 'minecraft:item/gold_nugget' };

// Inline sprite for a catalog icon ({atlas, sprite}), or null.
export const sprite = (icon) => (icon ? { object: 'atlas', atlas: icon.atlas, sprite: icon.sprite } : null);

// Scratch compound that macro functions read their $(variables) from.
export const V = 'storage vanilla_economy:ui v';

// "1,234" from a score into V.<key>.
export const fmt = (src, key) => [
  `scoreboard players operation #fmt ve.tmp = ${src}`,
  'function vanilla_economy:lib/fmt',
  `data modify ${V}.${key} set from storage vanilla_economy:tmp fmt`,
].join('\n');

// Plain integer from a score into V.<key>.
export const num = (src, key) => `execute store result ${V}.${key} int 1 run scoreboard players get ${src}`;
