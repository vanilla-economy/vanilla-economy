// Builds the shop catalog from the game's own data:
// items + default components, recipes (for prices and progression keys),
// item models (for icons) and tags (for categories).
import fs from 'node:fs';
import path from 'node:path';
import { CACHE, MC_VERSION } from '../../tools/mc.mjs';
import * as D from './data.mjs';
import { CATS, classify, sortKey } from './categories.mjs';

const V = path.join(CACHE, MC_VERSION);
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(V, f), 'utf8'));
const bare = (s) => s.replace(/^minecraft:/, '');

export const PAGE_SIZE = 45;
// Market depth: coins of sales volume that push an item's price to its floor.
const DEPTH_VALUE = 60000;

export function loadVanilla() {
  const reg = readJson('generated/reports/registries.json');
  const ids = Object.keys(reg['minecraft:item'].entries).map(bare);
  const comps = {};
  const dir = path.join(V, 'generated/reports/minecraft/components/item');
  for (const id of ids) comps[id] = JSON.parse(fs.readFileSync(path.join(dir, `${id}.json`), 'utf8')).components;
  return {
    ids, comps, registries: reg,
    blocks: new Set(Object.keys(reg['minecraft:block'].entries).map(bare)),
    entities: Object.keys(reg['minecraft:entity_type'].entries).map(bare),
    customStats: new Set(Object.keys(reg['minecraft:custom_stat'].entries).map(bare)),
    recipes: readJson('recipes.json'),
    tags: readJson('item_tags.json'),
    lang: readJson('lang.json'),
    itemDefs: readJson('item_defs.json'),
    models: readJson('models.json'),
    textures: new Set(readJson('textures.json')),
    enchantments: readJson('enchantments.json'),
    advancements: readJson('advancements.json'),
    version: readJson('version.json'),
  };
}

// ---------------------------------------------------------------------------
// Tags
// ---------------------------------------------------------------------------
function makeTagResolver(tags) {
  const cache = new Map();
  const resolve = (name) => {
    name = bare(name);
    if (cache.has(name)) return cache.get(name);
    const out = new Set();
    cache.set(name, out);
    const t = tags[name];
    if (t) for (const v of t.values) {
      const s = typeof v === 'string' ? v : v.id;
      if (s.startsWith('#')) for (const x of resolve(s.slice(1))) out.add(x);
      else out.add(bare(s));
    }
    return out;
  };
  return resolve;
}

// ---------------------------------------------------------------------------
// Recipes -> { out, count, groups: [[option ids]], add }
// ---------------------------------------------------------------------------
function parseRecipes(van, tag) {
  const opts = (ing) => {
    if (ing == null) return [];
    if (Array.isArray(ing)) return ing.flatMap(opts);
    if (typeof ing !== 'string') return opts(ing.item || ing.tag && `#${ing.tag}` || ing.id);
    return ing.startsWith('#') ? [...tag(ing.slice(1))] : [bare(ing)];
  };
  const out = [];
  for (const [name, r] of Object.entries(van.recipes)) {
    const type = bare(r.type);
    const res = r.result && (typeof r.result === 'string' ? { id: r.result } : r.result);
    if (!res || !res.id) continue;
    const base = { name, type, out: bare(res.id), count: res.count || 1, add: 0, groups: [] };
    if (type === 'crafting_shaped') {
      for (const row of r.pattern) for (const ch of row) if (ch !== ' ') base.groups.push(opts(r.key[ch]));
    } else if (type === 'crafting_shapeless') {
      for (const ing of r.ingredients) base.groups.push(opts(ing));
    } else if (['smelting', 'blasting', 'smoking', 'campfire_cooking'].includes(type)) {
      base.groups.push(opts(r.ingredient));
      base.add = D.FUEL_COST;
      base.cooked = true;
    } else if (type === 'stonecutting') {
      base.groups.push(opts(r.ingredient));
    } else if (type === 'smithing_transform') {
      base.groups.push(opts(r.template), opts(r.base), opts(r.addition));
    } else if (type === 'crafting_transmute') {
      base.groups.push(opts(r.input), opts(r.material));
    } else continue;
    if (base.groups.some((g) => g.length === 0)) continue;
    out.push(base);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Icons: a sprite that represents the item, when one can be found reliably
// ---------------------------------------------------------------------------
function makeIconResolver(van) {
  const modelTextures = (ref, depth = 0) => {
    const m = van.models[bare(ref)];
    if (!m || depth > 12) return {};
    return { ...(m.parent ? modelTextures(m.parent, depth + 1) : {}), ...(m.textures || {}) };
  };
  const leaf = (m) => {
    if (!m) return null;
    const t = bare(m.type || '');
    if (t === 'model') return m;
    if (t === 'condition') return leaf(m.on_false);
    if (t === 'select' || t === 'range_dispatch') return leaf(m.fallback || (m.cases && m.cases[0] && m.cases[0].model) || (m.entries && m.entries[0] && m.entries[0].model));
    if (t === 'composite') return leaf(m.models && m.models[0]);
    return null;
  };
  return (id) => {
    const def = van.itemDefs[id];
    const m = leaf(def && def.model);
    if (!m || (m.tints && m.tints.length)) return null;
    const tex = modelTextures(m.model);
    const str = (v) => (v && typeof v === 'object' ? v.sprite : v);
    const deref = (v, n = 0) => { v = str(v); return typeof v === 'string' && v.startsWith('#') && n < 8 ? deref(tex[v.slice(1)], n + 1) : v; };
    let pick = null;
    if (tex.layer0) pick = deref(tex.layer0);
    else for (const k of ['front', 'side', 'all', 'texture', 'top', 'end', 'particle']) if (tex[k]) { pick = deref(tex[k]); if (pick) break; }
    if (!pick) return null;
    pick = bare(pick);
    if (!van.textures.has(pick)) return null;
    if (pick.startsWith('item/')) return { atlas: 'minecraft:items', sprite: `minecraft:${pick}` };
    if (pick.startsWith('block/')) return { atlas: 'minecraft:blocks', sprite: `minecraft:${pick}` };
    return null;
  };
}

// Item predicate suffix matching only untouched stacks of an item.
const STATE_COMPONENTS = ['minecraft:container', 'minecraft:bundle_contents', 'minecraft:bees', 'minecraft:banner_patterns', 'minecraft:charged_projectiles'];
function plainPredicate(comps) {
  const parts = ['minecraft:enchantments={}', '!minecraft:custom_name', '!minecraft:custom_data'];
  if (comps['minecraft:max_damage'] != null) parts.push('minecraft:damage=0');
  for (const c of STATE_COMPONENTS) {
    const v = comps[c];
    if (v == null) continue;
    if (Array.isArray(v) && v.length === 0) parts.push(`${c}=[]`);
  }
  return `[${parts.join(',')}]`;
}

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

// ---------------------------------------------------------------------------
export function buildCatalog(van = loadVanilla()) {
  const tag = makeTagResolver(van.tags);
  const icon = makeIconResolver(van);
  const warnings = [];
  const errors = [];

  const excluded = (id) => D.EXCLUDE_IDS.has(id) || D.EXCLUDE_PATTERNS.some((re) => re.test(id));
  const allIds = new Set(van.ids);
  const shopIds = van.ids.filter((id) => !excluded(id));
  const shopSet = new Set(shopIds);

  // ---- prices -------------------------------------------------------------
  // value: exact worth in milli-coins (sell prices derive from it)
  const value = new Map();
  const fixed = new Set();
  for (const [id, p] of Object.entries(D.BASE)) {
    if (!allIds.has(id)) { warnings.push(`base price for unknown item "${id}"`); continue; }
    value.set(id, p * 1000); fixed.add(id);
  }
  for (const id of van.ids) {
    if (fixed.has(id)) continue;
    const pat = D.BASE_PATTERNS.find(([re]) => re.test(id));
    if (pat) { value.set(id, pat[1] * 1000); fixed.add(id); }
  }
  const recipes = parseRecipes(van, tag);
  for (const x of D.extraRecipes(allIds)) recipes.push({ name: `extra:${x.out}`, type: 'extra', out: x.out, count: 1, add: x.add, groups: x.inputs.map((i) => [i]) });

  // net cost of using an ingredient: its value minus what crafting hands back
  const net = (o, get) => {
    const v = get(o);
    if (v == null) return null;
    const rem = D.REMAINDERS[o];
    const back = rem ? get(rem) : 0;
    return rem && back == null ? null : Math.max(0, v - (back || 0));
  };
  const costOf = (r, get) => {
    let cost = r.add * 1000;
    for (const g of r.groups) {
      let best = Infinity;
      for (const o of g) { const v = net(o, get); if (v != null && v < best) best = v; }
      if (best === Infinity) return null;
      cost += best;
    }
    return cost;
  };
  for (let pass = 0; pass < 60; pass++) {
    let changed = false;
    for (const r of recipes) {
      if (fixed.has(r.out)) continue;
      const cost = costOf(r, (o) => value.get(o));
      if (cost == null) continue;
      const v = Math.floor(cost / r.count);
      if (!value.has(r.out) || v < value.get(r.out)) { value.set(r.out, Math.max(v, 1)); changed = true; }
    }
    if (!changed) break;
  }

  // ---- progression keys -----------------------------------------------------
  const key = new Map();
  for (const [id, k] of Object.entries(D.KEY_IDS)) {
    if (!allIds.has(id)) { warnings.push(`unlock key for unknown item "${id}"`); continue; }
    key.set(id, k);
  }
  // Raw materials have a key (or none). A crafted item needs the lowest key that
  // any recipe allows, where a recipe needs the highest key among its ingredients.
  // Least fixpoint from "unknown", so recipe cycles (slab <-> chiseled block)
  // cannot launder a key away.
  for (const id of van.ids) if (fixed.has(id) && !key.has(id)) key.set(id, 0);
  for (let pass = 0; pass < 60; pass++) {
    let changed = false;
    for (const r of recipes) {
      if (fixed.has(r.out)) continue;
      let k = 0;
      for (const g of r.groups) {
        let best = Infinity;
        for (const o of g) if (key.has(o)) best = Math.min(best, key.get(o));
        k = Math.max(k, best);
      }
      if (k === Infinity) continue;
      if (!key.has(r.out) || k < key.get(r.out)) { key.set(r.out, k); changed = true; }
    }
    if (!changed) break;
  }

  // ---- arbitrage check ------------------------------------------------------
  // Worst case: ingredients bought on sale (-25%), product sold "in demand" (75%
  // of value) if it is in the hot pool, otherwise at 50%.
  const hot = new Set(D.HOT_POOL);
  for (const h of hot) if (!shopSet.has(h)) warnings.push(`hot pool item "${h}" is not in the shop`);
  const buyOf = (id) => Math.ceil(value.get(id) / 1000);
  for (const r of recipes) {
    if (!shopSet.has(r.out) || !value.has(r.out)) continue;
    let cost = r.add;
    let ok = true;
    for (const g of r.groups) {
      let best = Infinity;
      for (const o of g) {
        if (!shopSet.has(o) || !value.has(o) || D.SELL_ONLY.has(o)) continue;
        const rem = D.REMAINDERS[o];
        best = Math.min(best, Math.max(0, buyOf(o) - (rem && value.has(rem) ? buyOf(rem) : 0)));
      }
      if (best === Infinity) { ok = false; break; }
      cost += best;
    }
    if (!ok) continue;
    const sellRatio = hot.has(r.out) ? 0.75 : 0.5;
    const gain = (value.get(r.out) / 1000) * r.count * sellRatio;
    if (gain > cost * 0.75 + 1e-9) errors.push(`arbitrage: ${r.name} turns ${cost} coins of ingredients into ${gain.toFixed(1)} coins of ${r.out}`);
  }

  // ---- items ----------------------------------------------------------------
  const ctx = { tag, comps: van.comps, isFood: (id) => van.comps[id]['minecraft:food'] != null };
  const items = [];
  for (const id of shopIds) {
    if (!value.has(id)) { errors.push(`no price for "${id}" (add a base price or exclude it)`); continue; }
    const c = van.comps[id];
    const nameC = c['minecraft:item_name'];
    const tkey = nameC && nameC.translate;
    if (!tkey || !van.lang[tkey]) warnings.push(`no translation for "${id}"`);
    const buy = Math.ceil(value.get(id) / 1000);
    const ic = icon(id);
    items.push({
      id, give: `minecraft:${id}`, body: { id: `minecraft:${id}`, count: 1 },
      name: { translate: tkey, fallback: van.lang[tkey] || id }, label: van.lang[tkey] || id,
      buy, value: value.get(id), stack: c['minecraft:max_stack_size'] || 1,
      key: key.get(id) || 0, pred: plainPredicate(c), icon: ic,
      buyable: !D.SELL_ONLY.has(id), sellable: true, hot: hot.has(id),
      sub: classify(id, ctx),
    });
  }

  // curated buy-only entries
  for (const r of D.ROCKETS) {
    items.push(special({
      id: 'firework_rocket', sid: `rocket_${r.flight}`, comp: `minecraft:fireworks={flight_duration:${r.flight}}`,
      compNbt: { 'minecraft:fireworks': { flight_duration: r.flight } },
      name: [{ translate: 'item.minecraft.firework_rocket', fallback: 'Firework Rocket' }, { text: ` (${van.lang['item.minecraft.firework_rocket.flight'] || 'Flight Duration:'} ${r.flight})` }],
      label: `Firework Rocket (Flight ${r.flight})`, buy: r.price, stack: 64, key: 0, sub: 'gear.mounts', icon: icon('firework_rocket'),
    }));
  }
  for (const [pid, tkey, price] of D.POTIONS) {
    if (!van.registries['minecraft:potion'].entries[`minecraft:${pid}`]) { warnings.push(`unknown potion ${pid}`); continue; }
    const t = `item.minecraft.potion.effect.${tkey}`;
    const tier = pid.startsWith('strong_') ? ' II' : pid.startsWith('long_') ? ' (extended)' : '';
    items.push(special({
      id: 'potion', sid: `potion_${pid}`, comp: `minecraft:potion_contents={potion:"minecraft:${pid}"}`,
      compNbt: { 'minecraft:potion_contents': { potion: `minecraft:${pid}` } },
      name: [{ translate: t, fallback: van.lang[t] || pid }, { text: tier }],
      label: `${van.lang[t] || pid}${tier}`, buy: price, stack: 1, key: 3, sub: 'home.brewing', icon: null,
    }));
  }
  for (const [eid, e] of Object.entries(van.enchantments)) {
    if (tag('minecraft:curse').has(eid) || /curse/.test(eid)) continue;
    const lvl = e.max_level || 1;
    const price = D.BOOK_PRICES[eid] || D.BOOK_PRICES.default;
    const t = `enchantment.minecraft.${eid}`;
    items.push(special({
      id: 'enchanted_book', sid: `book_${eid}`, comp: `minecraft:stored_enchantments={"minecraft:${eid}":${lvl}}`,
      compNbt: { 'minecraft:stored_enchantments': { [`minecraft:${eid}`]: lvl } },
      name: [{ translate: t, fallback: van.lang[t] || eid }, { text: lvl > 1 ? ` ${ROMAN[lvl]}` : '' }],
      label: `${van.lang[t] || eid}${lvl > 1 ? ` ${ROMAN[lvl]}` : ''}`, buy: price, stack: 1, key: 2, sub: 'gear.books', icon: icon('enchanted_book'),
    }));
  }
  function special(o) {
    return {
      id: o.id, sid: o.sid, give: `minecraft:${o.id}[${o.comp}]`, body: { id: `minecraft:${o.id}`, count: 1, components: o.compNbt },
      name: o.name, label: o.label, buy: o.buy, value: o.buy * 1000, stack: o.stack, key: o.key, pred: '', icon: o.icon,
      buyable: true, sellable: false, hot: false, sub: o.sub, special: true,
    };
  }

  // ---- sub-categories and pages --------------------------------------------
  const subs = [];
  const cats = CATS.map((c, ci) => ({ ...c, index: ci, subs: [] }));
  for (const c of cats) {
    for (const s of CATS[c.index].subs) {
      const list = items.filter((it) => it.sub === s.key);
      if (!list.length) { warnings.push(`sub-category ${s.key} is empty`); continue; }
      list.sort((a, b) => (a.special || b.special)
        ? (a.special === b.special ? a.label.localeCompare(b.label) : (a.special ? 1 : -1))
        : sortKey(a.id, s.key).localeCompare(sortKey(b.id, s.key)));
      const sub = { ...s, index: subs.length, cat: c.index, items: list, pages: [] };
      for (let i = 0; i < list.length; i += PAGE_SIZE) sub.pages.push(list.slice(i, i + PAGE_SIZE));
      subs.push(sub);
      c.subs.push(sub);
    }
  }
  const known = new Set(subs.map((s) => s.key));
  for (const it of items) if (!known.has(it.sub)) errors.push(`item ${it.id} assigned to unknown sub-category ${it.sub}`);

  // stable index: catalog order
  const ordered = subs.flatMap((s) => s.items);
  ordered.forEach((it, i) => {
    it.index = i;
    it.depth = Math.max(32, Math.min(50000, Math.round(DEPTH_VALUE / it.buy)));
  });
  for (const s of subs) if (!items.find((it) => it.id === s.icon)) warnings.push(`icon item "${s.icon}" of ${s.key} is not in the shop`);

  return { items: ordered, subs, cats, keys: D.KEYS, warnings, errors, van, tag, iconOf: icon, value };
}
