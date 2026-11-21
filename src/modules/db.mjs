// Catalog database: writes every shop item into storage vanilla_economy:db at load.
//   items[i] = { i, id, g (give string), pr (plain-stack predicate), ib (item for previews),
//                n (name component), ic (icon component), p (buy), v (value, milli-coins),
//                st (stack size), u (unlock key), d (market depth), f (1 buyable | 2 sellable),
//                s (sub-category), h (in the hot pool), md (max durability) }
//   idx."minecraft:<id>" = i      (plain items only, for selling by id)
//   subs[s] = { n (name), c (category), np (page count), pages: [[i, ...], ...] }
import crypto from 'node:crypto';
import { snbt, sprite } from '../lib/kit.mjs';

const CHUNK = 150;

export default function db(ctx) {
  const { pack, F, cat } = ctx;

  const records = cat.items.map((it) => ({
    i: it.index, id: `minecraft:${it.id}`, g: it.give, pr: it.pred, ib: it.body,
    n: it.name, ic: sprite(it.icon) || { text: '' }, p: it.buy, v: Math.min(it.value, 500000000),
    st: it.stack, u: it.key, d: it.depth, f: (it.buyable ? 1 : 0) | (it.sellable ? 2 : 0),
    s: cat.subs.find((s) => s.key === it.sub).index, h: it.hot ? 1 : 0,
    md: cat.van.comps[it.id]['minecraft:max_damage'] || 0,
    tk: it.body.components || {},   // components a display copy of the item needs
  }));
  const idx = {};
  for (const it of cat.items) if (!it.special) idx[`minecraft:${it.id}`] = it.index;
  const subs = cat.subs.map((s) => ({ n: s.name, c: s.cat, np: s.pages.length, pages: s.pages.map((p) => p.map((it) => it.index)) }));
  const hot = cat.items.filter((it) => it.hot).map((it) => ({ i: it.index }));
  const deal = cat.items.filter((it) => it.buyable && it.buy >= 20).map((it) => ({ i: it.index }));
  const keys = cat.keys.map((k) => (k ? { name: k.name, hint: k.hint } : { name: '', hint: '' }));

  // other modules add their own tables / reset steps here
  ctx.dbRebuild = [];

  const chunks = [];
  for (let i = 0; i < records.length; i += CHUNK) chunks.push(records.slice(i, i + CHUNK));
  chunks.forEach((chunk, n) => {
    F(`db/items_${n}`, chunk.map((r) => `data modify storage vanilla_economy:db items append value ${snbt(r)}`).join('\n'));
  });
  const idxEntries = Object.entries(idx);
  const idxChunks = [];
  for (let i = 0; i < idxEntries.length; i += 400) idxChunks.push(Object.fromEntries(idxEntries.slice(i, i + 400)));

  // Runs once every module has registered, so the version covers everything
  // that is stored in vanilla_economy:db and a changed table triggers a rebuild.
  ctx.finalizers.push(() => {
    const extra = ctx.dbRebuild.join('\n');
    const ver = crypto.createHash('sha1').update(JSON.stringify([records, idx, subs, hot, deal, keys, extra])).digest('hex').slice(0, 12);
    ctx.dbVersion = ver;
    F('db/rebuild', `
      data modify storage vanilla_economy:db items set value []
      ${chunks.map((_, n) => `function vanilla_economy:db/items_${n}`).join('\n')}
      data modify storage vanilla_economy:db idx set value {}
      ${idxChunks.map((c) => `data modify storage vanilla_economy:db idx merge value ${snbt(c)}`).join('\n')}
      data modify storage vanilla_economy:db subs set value ${snbt(subs)}
      data modify storage vanilla_economy:db hot set value ${snbt(hot)}
      data modify storage vanilla_economy:db deal set value ${snbt(deal)}
      data modify storage vanilla_economy:db keys set value ${snbt(keys)}
      ${extra || '# no extra tables'}
      data modify storage vanilla_economy:db ver set value "${ver}"
    `);
    // only rebuild when the catalog actually changed
    pack.hook('load', `execute unless data storage vanilla_economy:db {ver:"${ver}"} run function vanilla_economy:db/rebuild`);
  });
}
