// Chest shop: /trigger shop puts a double chest in front of the player.
// Every slot holds a marked "token" item; taking one out is a click.
//
// The 54 slots live in two chest blocks. A marker entity sits in each block:
//   ve.top = rows 1-3 (GUI slots 0..26), ve.bot = rows 4-6 (GUI slots 27..53)
// The current contents are built in storage vanilla_economy:tmp g {top:[27],bot:[27]},
// copied into the blocks and remembered in vanilla_economy:gui s.p<pid>, so a click can
// be looked up by slot and the chest restored.
import { t, snbt, raw, byte, V, fmt, num } from '../lib/kit.mjs';

const T = 'storage vanilla_economy:tmp';
const TOKEN = '*[minecraft:custom_data~{veco:1b}]';
const L = (text, color = 'gray') => ({ text, color, italic: false });
const half = (g) => (g < 27 ? 'top' : 'bot');
const VIEW = { MAIN: 0, CAT: 1, LIST: 2, ITEM: 3, SELL: 4 };
const MAX_QTY = 2304;
const IDLE_TICKS = 6000;

// a token item for GUI slot g
function tok(g, id, a, o = {}) {
  const comps = { ...(o.comps || {}), 'minecraft:custom_data': { veco: byte(1), a, v: o.v ?? 0 } };
  if (o.name) comps['minecraft:custom_name'] = Array.isArray(o.name) ? o.name : L(o.name, o.color || 'white');
  if (o.lore) comps['minecraft:lore'] = o.lore;
  if (o.hide) comps['minecraft:tooltip_display'] = { hide_tooltip: true };
  if (o.glint) comps['minecraft:enchantment_glint_override'] = true;
  return { Slot: byte(g % 27), id: `minecraft:${id}`, count: o.count ?? 1, components: comps };
}
const filler = (g) => tok(g, 'light_gray_stained_glass_pane', 'none', { hide: true });
const put = (g, item) => { const s = snbt(item); return `${s.includes('$(') ? '$' : ''}data modify ${T} g.${half(g)}[{Slot:${g % 27}b}] set value ${s}`; };

export default function gui(ctx) {
  const { pack, F, K, cat } = ctx;

  pack.objective('ve.open');   // shop chest is out
  pack.objective('ve.idle');
  pack.objective('ve.view');
  pack.objective('ve.cat');
  pack.objective('ve.sub');
  pack.objective('ve.pg');
  pack.objective('ve.item');
  pack.objective('ve.qty');
  pack.objective('ve.nbuy');
  pack.objective('ve.nsold');
  pack.objective('ve.isig');    // inventory signature when the view was last drawn
  pack.objective('ve.ival');    // backpack value shown on the sell page
  pack.objective('ve.icnt');    // backpack item count shown on the sell page
  pack.objective('ve.rt');      // ticks since the sell page last re-checked the backpack
  for (let k = 1; k < cat.keys.length; k++) pack.objective(`ve.u${k}`);
  pack.hook('first_join', `
    scoreboard players set @s ve.open 0
    scoreboard players set @s ve.nbuy 0
    scoreboard players set @s ve.nsold 0
  `);

  const iconItem = (id) => (cat.items.find((i) => i.id === id && !i.special) ? id : 'chest');
  const base = { top: Array.from({ length: 27 }, (_, i) => filler(i)), bot: Array.from({ length: 27 }, (_, i) => filler(27 + i)) };
  const BASE = `data modify ${T} g set value ${snbt(base)}`;

  // ---- opening and closing ----------------------------------------------------------
  // direction the player faces -> where the two chest blocks go (first block = rows 1-3)
  const DIRS = [
    { name: 'south', sel: 'y_rotation=-45..45', p1: '~ ~1 ~1', p2: '~-1 ~1 ~1', facing: 'north' },
    { name: 'west', sel: 'y_rotation=45..135', p1: '~-1 ~1 ~', p2: '~-1 ~1 ~-1', facing: 'east' },
    { name: 'east', sel: 'y_rotation=-135..-45', p1: '~1 ~1 ~', p2: '~1 ~1 ~1', facing: 'west' },
    { name: 'north', sel: null, p1: '~ ~1 ~-1', p2: '~1 ~1 ~-1', facing: 'south' },
  ];
  const chestName = snbt({ CustomName: { text: 'Shop', color: 'dark_green' } });
  for (const d of DIRS) {
    F(`gui/place/${d.name}`, `
      scoreboard players set #placed ve.tmp 1
      execute unless block ${d.p1} #minecraft:air run return fail
      execute unless block ${d.p2} #minecraft:air run return fail
      execute positioned ${d.p1} if block ~ ~-1 ~ minecraft:hopper run return fail
      execute positioned ${d.p2} if block ~ ~-1 ~ minecraft:hopper run return fail
      setblock ${d.p1} minecraft:chest[facing=${d.facing},type=right]${chestName}
      setblock ${d.p2} minecraft:chest[facing=${d.facing},type=left]${chestName}
      execute positioned ${d.p1} run summon minecraft:marker ~0.5 ~0.5 ~0.5 {Tags:["ve.gui","ve.top","ve.new"]}
      execute positioned ${d.p2} run summon minecraft:marker ~0.5 ~0.5 ~0.5 {Tags:["ve.gui","ve.bot","ve.new"]}
      scoreboard players operation @e[type=minecraft:marker,tag=ve.new] ve.pid = @s ve.pid
      tag @e[type=minecraft:marker,tag=ve.new] remove ve.new
      return 1
    `);
  }
  F('gui/toggle', `
    scoreboard players set @s shop 0
    scoreboard players enable @s shop
    execute if score @s ve.open matches 1 run return run function vanilla_economy:gui/close
    function vanilla_economy:gui/open
  `);
  pack.hook('tick', 'execute as @a[scores={shop=1..}] at @s run function vanilla_economy:gui/toggle');
  const placeLines = DIRS.map((d) => `execute if score #placed ve.tmp matches 0 ${d.sel ? `if entity @s[${d.sel}] ` : ''}align xyz store success score #ok ve.tmp run function vanilla_economy:gui/place/${d.name}`);
  F('gui/open', `
    function vanilla_economy:gui/remove
    scoreboard players set #placed ve.tmp 0
    scoreboard players set #ok ve.tmp 0
    ${placeLines.join('\n')}
    execute if score #ok ve.tmp matches 0 run return run tellraw @s ${snbt([t('[Economy] ', 'gold'), t('No room for the shop chest. Stand somewhere with two free blocks in front of you at head height.', 'red')])}
    scoreboard players set @s ve.open 1
    scoreboard players set @s ve.idle 0
    scoreboard players set @s ve.view ${VIEW.MAIN}
    scoreboard players set @s ve.qty 1
    function vanilla_economy:gui/unlocks
    function vanilla_economy:gui/view
    playsound minecraft:block.chest.open master @s ~ ~ ~ 0.6 1
    title @s actionbar ${snbt([t('Right-click the chest to shop. ', 'yellow'), t('/trigger shop closes it.', 'gray')])}
  `);
  // removes this player's chest blocks and markers (run as the player)
  F('gui/remove', `
    scoreboard players operation #pid ve.tmp = @s ve.pid
    execute as @e[type=minecraft:marker,tag=ve.gui] if score @s ve.pid = #pid ve.tmp at @s run function vanilla_economy:gui/remove_one
  `);
  F('gui/remove_one', `
    execute if block ~ ~ ~ minecraft:chest run data remove block ~ ~ ~ Items
    execute if block ~ ~ ~ minecraft:chest run setblock ~ ~ ~ minecraft:air
    kill @s
  `);
  F('gui/close', `
    function vanilla_economy:gui/remove
    scoreboard players set @s ve.open 0
    clear @s ${TOKEN}
    playsound minecraft:block.chest.close master @s ~ ~ ~ 0.6 1
  `);
  pack.hook('join', `
    function vanilla_economy:gui/remove
    scoreboard players set @s ve.open 0
    clear @s ${TOKEN}
  `);
  pack.hook('load', `
    execute as @e[type=minecraft:marker,tag=ve.gui] at @s run function vanilla_economy:gui/remove_one
    scoreboard players set @a ve.open 0
    clear @a ${TOKEN}
  `);
  pack.hook('uninstall', `
    execute as @e[type=minecraft:marker,tag=ve.gui] at @s run function vanilla_economy:gui/remove_one
    clear @a ${TOKEN}
  `);

  // ---- per-tick upkeep and click detection ---------------------------------------------
  const mine = (tag) => `@e[type=minecraft:marker,tag=${tag},distance=..8]`;
  F('gui/tick', `
    scoreboard players operation #pid ve.tmp = @s ve.pid
    scoreboard players set #ok ve.tmp 0
    execute as ${mine('ve.top')} if score @s ve.pid = #pid ve.tmp at @s if block ~ ~ ~ minecraft:chest run scoreboard players add #ok ve.tmp 1
    execute as ${mine('ve.bot')} if score @s ve.pid = #pid ve.tmp at @s if block ~ ~ ~ minecraft:chest run scoreboard players add #ok ve.tmp 1
    execute unless score #ok ve.tmp matches 2 run return run function vanilla_economy:gui/close
    scoreboard players add @s ve.idle 1
    execute if score @s ve.idle matches ${IDLE_TICKS}.. run return run function vanilla_economy:gui/close
    scoreboard players set #clicked ve.tmp 0
    execute as ${mine('ve.top')} if score @s ve.pid = #pid ve.tmp at @s run function vanilla_economy:gui/scan_top
    execute as ${mine('ve.bot')} if score @s ve.pid = #pid ve.tmp at @s run function vanilla_economy:gui/scan_bot
    clear @s ${TOKEN}
    kill @e[type=minecraft:item,distance=..16,nbt={Item:{components:{"minecraft:custom_data":{veco:1b}}}}]
    execute if score #clicked ve.tmp matches 1 run function vanilla_economy:gui/click
    execute if score #clicked ve.tmp matches 0 if score @s ve.view matches ${VIEW.ITEM}..${VIEW.SELL} run function vanilla_economy:gui/inv_watch
  `);
  pack.hook('tick', 'execute as @a[scores={ve.open=1}] at @s run function vanilla_economy:gui/tick');

  // ---- live refresh: pages that show what the player carries redraw when it changes ----------
  // signature = items in the backpack (slots 9-35) * 10000 + items in the whole inventory
  F('gui/inv_sig', `
    execute store result score #sa ve.tmp if items entity @s container.* *
    execute store result score #sig ve.tmp if items entity @s inventory.* *
    scoreboard players operation #sig ve.tmp *= ${K(10000)}
    scoreboard players operation #sig ve.tmp += #sa ve.tmp
  `);
  F('gui/inv_watch', `
    function vanilla_economy:gui/inv_sig
    execute unless score #sig ve.tmp = @s ve.isig run return run function vanilla_economy:gui/view
    execute unless score @s ve.view matches ${VIEW.SELL} run return 0
    scoreboard players add @s ve.rt 1
    execute if score @s ve.rt matches ..9 run return 0
    scoreboard players set @s ve.rt 0
    scoreboard players set #exec ve.tmp 0
    function vanilla_economy:gui/scan
    execute unless score #invtotal ve.tmp = @s ve.ival run return run function vanilla_economy:gui/view
    execute unless score #invn ve.tmp = @s ve.icnt run return run function vanilla_economy:gui/view
  `);
  for (const h of ['top', 'bot']) {
    F(`gui/scan_${h}`, Array.from({ length: 27 }, (_, s) => `execute unless items block ~ ~ ~ container.${s} ${TOKEN} run function vanilla_economy:gui/changed {h:"${h}",s:${s}}`).join('\n'));
  }
  // a slot no longer holds its token: something of the player's may be there instead
  F('gui/changed', `
    $execute if data block ~ ~ ~ Items[{Slot:$(s)b}] run function vanilla_economy:gui/eject {s:$(s)}
    execute if score #clicked ve.tmp matches 1 run return 0
    scoreboard players set #clicked ve.tmp 1
    $data modify ${T} ck merge value {h:"$(h)",s:$(s)}
  `);
  // hand a stray item back by dropping it on top of the chest
  F('gui/eject', `
    summon minecraft:item ~ ~0.8 ~ {Tags:["ve.eject"],PickupDelay:0s,Item:{id:"minecraft:stone",count:1}}
    $data modify entity @e[type=minecraft:item,tag=ve.eject,limit=1,sort=nearest] Item set from block ~ ~ ~ Items[{Slot:$(s)b}]
    tag @e[type=minecraft:item,tag=ve.eject] remove ve.eject
  `);
  F('gui/click', `
    scoreboard players set @s ve.idle 0
    execute store result ${T} ck.pid int 1 run scoreboard players get @s ve.pid
    data modify ${T} click set value {a:"none",v:0}
    function vanilla_economy:gui/click_load with ${T} ck
    execute store result score #v ve.tmp run data get ${T} click.v
    function vanilla_economy:gui/act
    execute if score @s ve.open matches 1 run function vanilla_economy:gui/view
  `);
  F('gui/click_load', `$data modify ${T} click set from storage vanilla_economy:gui s.p$(pid).$(h)[{Slot:$(s)b}].components."minecraft:custom_data"`);

  // copies the freshly built view into the two chest blocks
  F('gui/flush', `
    execute store result ${T} ck.pid int 1 run scoreboard players get @s ve.pid
    function vanilla_economy:gui/remember with ${T} ck
    scoreboard players operation #pid ve.tmp = @s ve.pid
    execute as ${mine('ve.top')} if score @s ve.pid = #pid ve.tmp at @s run data modify block ~ ~ ~ Items set from ${T} g.top
    execute as ${mine('ve.bot')} if score @s ve.pid = #pid ve.tmp at @s run data modify block ~ ~ ~ Items set from ${T} g.bot
  `);
  F('gui/remember', `$data modify storage vanilla_economy:gui s.p$(pid) set from ${T} g`);

  // ---- actions ---------------------------------------------------------------------------
  const is = (a) => `execute if data ${T} click{a:"${a}"} run`;
  F('gui/act', `
    ${is('none')} return 0
    playsound minecraft:ui.button.click master @s ~ ~ ~ 0.4 1
    ${is('close')} return run function vanilla_economy:gui/close
    ${is('main')} return run scoreboard players set @s ve.view ${VIEW.MAIN}
    ${is('cat')} return run function vanilla_economy:gui/go_cat
    ${is('sub')} return run function vanilla_economy:gui/go_sub
    ${is('page')} return run scoreboard players operation @s ve.pg = #v ve.tmp
    ${is('item')} return run function vanilla_economy:gui/go_item
    ${is('back')} return run function vanilla_economy:gui/go_back
    ${is('qty')} return run function vanilla_economy:gui/add_qty
    ${is('buy')} return run function vanilla_economy:gui/buy
    ${is('sell')} return run function vanilla_economy:gui/sell
    ${is('sellall')} return run function vanilla_economy:gui/sell_all
    ${is('sellinv')} return run scoreboard players set @s ve.view ${VIEW.SELL}
    ${is('sellok')} return run function vanilla_economy:gui/sell_inv
  `);
  F('gui/go_cat', `
    scoreboard players operation @s ve.cat = #v ve.tmp
    scoreboard players set @s ve.view ${VIEW.CAT}
  `);
  F('gui/go_sub', `
    scoreboard players operation @s ve.sub = #v ve.tmp
    scoreboard players set @s ve.pg 0
    scoreboard players set @s ve.view ${VIEW.LIST}
  `);
  F('gui/go_item', `
    scoreboard players operation @s ve.item = #v ve.tmp
    scoreboard players set @s ve.qty 1
    scoreboard players set @s ve.view ${VIEW.ITEM}
  `);
  F('gui/go_back', `
    execute if score @s ve.view matches ${VIEW.ITEM} run return run scoreboard players set @s ve.view ${VIEW.LIST}
    execute if score @s ve.view matches ${VIEW.LIST} run return run scoreboard players set @s ve.view ${VIEW.CAT}
    scoreboard players set @s ve.view ${VIEW.MAIN}
  `);
  F('gui/add_qty', `
    scoreboard players operation @s ve.qty += #v ve.tmp
    execute if score @s ve.qty matches ..0 run scoreboard players set @s ve.qty 1
    execute if score @s ve.qty matches ${MAX_QTY + 1}.. run scoreboard players set @s ve.qty ${MAX_QTY}
  `);

  // ---- catalog access and prices -----------------------------------------------------------
  F('gui/load_item', `$data modify ${T} it set from storage vanilla_economy:db items[$(i)]`);
  F('gui/load_cur', `
    execute store result ${T} a.i int 1 run scoreboard players get @s ve.item
    data remove ${T} it
    function vanilla_economy:gui/load_item with ${T} a
  `);
  F('gui/unlocks', cat.keys.map((k, i) => (k ? `execute store success score @s ve.u${i} if entity @s[advancements={${k.adv}=true}]` : null)).filter(Boolean).join('\n'));
  F('gui/check_key', '$execute unless score @s ve.u$(u) matches 1 run scoreboard players set #locked ve.tmp 1');
  // in: vanilla_economy:tmp it, #q   out: #buy #cost #sm (milli-coins each) #total #locked #canbuy #cansell #st
  F('gui/calc', `
    execute store result score #P ve.tmp run data get ${T} it.p
    execute store result score #V ve.tmp run data get ${T} it.v
    execute store result score #I ve.tmp run data get ${T} it.i
    execute store result score #U ve.tmp run data get ${T} it.u
    execute store result score #st ve.tmp run data get ${T} it.st
    execute store result score #canbuy ve.tmp run data get ${T} it.f
    scoreboard players operation #cansell ve.tmp = #canbuy ve.tmp
    scoreboard players operation #canbuy ve.tmp %= ${K(2)}
    scoreboard players operation #cansell ve.tmp /= ${K(2)}
    scoreboard players set #locked ve.tmp 0
    execute if score #prog ve.cfg matches 1 if score #U ve.tmp matches 1.. run function vanilla_economy:gui/check_key with ${T} it
    execute if score #locked ve.tmp matches 1 run scoreboard players set #canbuy ve.tmp 0
    scoreboard players operation #buy ve.tmp = #P ve.tmp
    scoreboard players operation #sm ve.tmp = #V ve.tmp
    execute if score #V ve.tmp matches 10000000.. run scoreboard players operation #sm ve.tmp /= ${K(1000)}
    scoreboard players operation #sm ve.tmp *= #sellpct ve.cfg
    scoreboard players operation #sm ve.tmp /= ${K(100)}
    execute if score #V ve.tmp matches 10000000.. run scoreboard players operation #sm ve.tmp *= ${K(1000)}
    scoreboard players operation #total ve.tmp = #sm ve.tmp
    scoreboard players operation #total ve.tmp /= ${K(1000)}
    scoreboard players operation #total ve.tmp *= #q ve.tmp
    scoreboard players operation #r ve.tmp = #sm ve.tmp
    scoreboard players operation #r ve.tmp %= ${K(1000)}
    scoreboard players operation #r ve.tmp *= #q ve.tmp
    scoreboard players operation #r ve.tmp /= ${K(1000)}
    scoreboard players operation #total ve.tmp += #r ve.tmp
    scoreboard players operation #cost ve.tmp = #buy ve.tmp
    scoreboard players operation #cost ve.tmp *= #q ve.tmp
  `);
  F('gui/own', `$execute store result score #own ve.tmp if items entity @s container.* $(id)$(pr)`);

  // ---- views -------------------------------------------------------------------------------
  F('gui/view', `
    ${BASE}
    ${fmt('@s ve.bal', 'bal')}
    execute if score @s ve.view matches ${VIEW.MAIN} run function vanilla_economy:gui/v_main
    execute if score @s ve.view matches ${VIEW.CAT} run function vanilla_economy:gui/v_cat
    execute if score @s ve.view matches ${VIEW.LIST} run function vanilla_economy:gui/v_list
    execute if score @s ve.view matches ${VIEW.ITEM} run function vanilla_economy:gui/v_item
    execute if score @s ve.view matches ${VIEW.SELL} run function vanilla_economy:gui/v_sell
    function vanilla_economy:gui/nav with ${V}
    function vanilla_economy:gui/flush
    function vanilla_economy:gui/inv_sig
    scoreboard players operation @s ve.isig = #sig ve.tmp
    scoreboard players set @s ve.rt 0
  `);
  F('gui/nav', `
    ${put(49, tok(49, 'gold_nugget', 'none', { name: 'Your wallet', color: 'gold', lore: [L('$(bal) coins', 'yellow')] }))}
    ${put(53, tok(53, 'barrier', 'close', { name: 'Close the shop', color: 'red' }))}
  `);
  const BACK = (label = 'Back') => put(45, tok(45, 'arrow', 'back', { name: label, color: 'aqua' }));

  // main: categories
  const catSlots = [10, 11, 12, 13, 14, 15, 16, 20, 21, 22, 23, 24];
  F('gui/v_main', `
    ${cat.cats.map((c, n) => put(catSlots[n], tok(catSlots[n], iconItem(c.icon), 'cat', { v: c.index, name: c.name, color: 'yellow', lore: [L(`${c.subs.reduce((a, s) => a + s.items.length, 0)} items`)] }))).join('\n')}
    ${put(40, tok(40, 'hopper', 'sellinv', { name: 'Sell my backpack', color: 'green', lore: [L('Sells everything sellable in your backpack.'), L('Your hotbar, armour and enchanted,'), L('renamed or damaged items are kept.'), L('You confirm first.', 'yellow')] }))}
    ${put(45, tok(45, 'book', 'none', { name: 'How it works', color: 'aqua', lore: [L('Click a category, then an item.'), L('Set the amount, then Buy or Sell.'), L('You earn coins by mining, digging,'), L('chopping, harvesting, fishing'), L('and killing monsters.')] }))}
  `);

  // category: sub-categories
  const subSlots = [10, 11, 12, 13, 14, 15, 16, 19, 20, 21, 22, 23, 24, 25, 28, 29, 30, 31, 32, 33, 34];
  for (const c of cat.cats) {
    F(`gui/v_cat/${c.index}`, c.subs.map((s, n) => put(subSlots[n], tok(subSlots[n], iconItem(s.icon), 'sub', { v: s.index, name: s.name, color: 'yellow', lore: [L(`${s.items.length} items`)] }))).join('\n'));
  }
  F('gui/v_cat', `
    ${cat.cats.map((c) => `execute if score @s ve.cat matches ${c.index} run function vanilla_economy:gui/v_cat/${c.index}`).join('\n')}
    ${BACK('Back to categories')}
  `);

  // item list: 45 per page
  F('gui/list_load', `
    $data modify ${T} sub set from storage vanilla_economy:db subs[$(s)]
    $data modify ${T} list set from ${T} sub.pages[$(p)]
  `);
  F('gui/v_list', `
    execute store result ${T} a.s int 1 run scoreboard players get @s ve.sub
    execute store result ${T} a.p int 1 run scoreboard players get @s ve.pg
    data remove ${T} sub
    data remove ${T} list
    function vanilla_economy:gui/list_load with ${T} a
    execute unless data ${T} list run scoreboard players set @s ve.pg 0
    execute unless data ${T} list run data modify ${T} a.p set value 0
    execute unless data ${T} list run function vanilla_economy:gui/list_load with ${T} a
    scoreboard players set #sl ve.tmp 0
    execute if data ${T} list[0] run function vanilla_economy:gui/list_each
    execute store result score #np ve.tmp run data get ${T} sub.np
    scoreboard players operation #x ve.tmp = @s ve.pg
    scoreboard players add #x ve.tmp 1
    ${num('#x ve.tmp', 'pgn')}
    ${num('#np ve.tmp', 'pgc')}
    scoreboard players operation #x ve.tmp = @s ve.pg
    scoreboard players remove #x ve.tmp 1
    execute if score #x ve.tmp matches ..-1 run scoreboard players operation #x ve.tmp = #np ve.tmp
    execute if score #x ve.tmp = #np ve.tmp run scoreboard players remove #x ve.tmp 1
    ${num('#x ve.tmp', 'prev')}
    scoreboard players operation #x ve.tmp = @s ve.pg
    scoreboard players add #x ve.tmp 1
    execute if score #x ve.tmp >= #np ve.tmp run scoreboard players set #x ve.tmp 0
    ${num('#x ve.tmp', 'next')}
    data modify ${V}.ltitle set from ${T} sub.n
    execute if score #np ve.tmp matches 2.. run function vanilla_economy:gui/list_nav with ${V}
    function vanilla_economy:gui/list_info with ${V}
    ${BACK()}
  `);
  F('gui/list_nav', `
    ${put(47, tok(47, 'spectral_arrow', 'page', { v: raw('$(prev)'), name: 'Previous page', color: 'aqua' }))}
    ${put(51, tok(51, 'spectral_arrow', 'page', { v: raw('$(next)'), name: 'Next page', color: 'aqua' }))}
  `);
  F('gui/list_info', put(48, tok(48, 'paper', 'none', { name: '$(ltitle)', color: 'yellow', lore: [L('Page $(pgn) of $(pgc)')] })));
  F('gui/list_each', `
    data modify ${T} a.i set from ${T} list[0]
    data remove ${T} list[0]
    data remove ${T} it
    function vanilla_economy:gui/load_item with ${T} a
    execute if data ${T} it run function vanilla_economy:gui/list_row
    scoreboard players add #sl ve.tmp 1
    execute if data ${T} list[0] if score #sl ve.tmp matches ..44 run function vanilla_economy:gui/list_each
  `);
  const rowBase = raw('{Slot:$(sl)b,id:"$(id)",count:1,components:$(tk)}');
  const rowPath = `${T} g.$(h)[{Slot:$(sl)b}]`;
  const rowData = { veco: byte(1), a: 'item', v: raw('$(i)') };
  F('gui/list_row', `
    scoreboard players set #q ve.tmp 1
    function vanilla_economy:gui/calc
    data modify ${T} r set value {h:"top"}
    execute if score #sl ve.tmp matches 27.. run data modify ${T} r.h set value "bot"
    scoreboard players operation #x ve.tmp = #sl ve.tmp
    scoreboard players operation #x ve.tmp %= ${K(27)}
    execute store result ${T} r.sl int 1 run scoreboard players get #x ve.tmp
    data modify ${T} r.id set from ${T} it.id
    data modify ${T} r.tk set from ${T} it.tk
    data modify ${T} r.i set from ${T} it.i
    data modify ${T} r.u set from ${T} it.u
    scoreboard players operation #fmt ve.tmp = #buy ve.tmp
    function vanilla_economy:lib/fmt
    data modify ${T} r.bp set from ${T} fmt
    scoreboard players operation #fmt ve.tmp = #sm ve.tmp
    function vanilla_economy:lib/fmt_milli
    data modify ${T} r.sp set from ${T} fmt
    function vanilla_economy:gui/row_item with ${T} r
    execute if score #locked ve.tmp matches 1 run return run function vanilla_economy:gui/row_locked with ${T} r
    execute if score #cansell ve.tmp matches 0 run return run function vanilla_economy:gui/row_buyonly with ${T} r
    execute if score #canbuy ve.tmp matches 0 run return run function vanilla_economy:gui/row_sellonly with ${T} r
    function vanilla_economy:gui/row_normal with ${T} r
  `);
  F('gui/row_item', `$data modify ${rowPath} set value ${snbt(rowBase)}`);
  const rowLore = (lore) => `$data modify ${rowPath}.components merge value ${snbt({ 'minecraft:custom_data': rowData, 'minecraft:lore': lore })}`;
  F('gui/row_normal', rowLore([[L('Buy: '), L('$(bp)', 'gold')], [L('Sell: '), L('$(sp)', 'green')], L('Click to trade', 'dark_gray')]));
  F('gui/row_buyonly', rowLore([[L('Buy: '), L('$(bp)', 'gold')], L('Cannot be sold back', 'dark_gray'), L('Click to buy', 'dark_gray')]));
  F('gui/row_sellonly', rowLore([L('Not for sale'), [L('Sell: '), L('$(sp)', 'green')], L('Click to sell', 'dark_gray')]));
  F('gui/row_locked', `
    $data modify ${T} r.hint set from storage vanilla_economy:db keys[$(u)].hint
    function vanilla_economy:gui/row_locked2 with ${T} r
  `);
  F('gui/row_locked2', rowLore([L('Locked', 'red'), [L('To unlock: '), L('$(hint)', 'white')], [L('Sell: '), L('$(sp)', 'green')]]));

  // item: quantity, buy, sell
  const qtyBtn = (g, n) => put(g, tok(g, n < 0 ? 'red_stained_glass_pane' : 'lime_stained_glass_pane', 'qty', { v: n, name: `${n > 0 ? '+' : ''}${n}`, color: n < 0 ? 'red' : 'green', count: Math.min(64, Math.abs(n)) }));
  F('gui/v_item', `
    function vanilla_economy:gui/load_cur
    execute unless data ${T} it run return run scoreboard players set @s ve.view ${VIEW.MAIN}
    scoreboard players operation #q ve.tmp = @s ve.qty
    function vanilla_economy:gui/calc
    scoreboard players set #own ve.tmp 0
    execute if score #cansell ve.tmp matches 1 run function vanilla_economy:gui/own with ${T} it
    ${fmt('#buy ve.tmp', 'bp')}
    scoreboard players operation #fmt ve.tmp = #sm ve.tmp
    function vanilla_economy:lib/fmt_milli
    data modify ${V}.sp set from ${T} fmt
    ${fmt('#cost ve.tmp', 'cost')}
    ${fmt('#total ve.tmp', 'gain')}
    ${num('@s ve.qty', 'qty')}
    ${num('#own ve.tmp', 'own')}
    scoreboard players operation #x ve.tmp = @s ve.qty
    execute if score #x ve.tmp matches 65.. run scoreboard players set #x ve.tmp 64
    ${num('#x ve.tmp', 'qc')}
    data modify ${V}.id set from ${T} it.id
    data modify ${V}.tk set from ${T} it.tk
    function vanilla_economy:gui/item_show with ${V}
    ${qtyBtn(19, -64)}
    ${qtyBtn(20, -16)}
    ${qtyBtn(21, -1)}
    ${qtyBtn(23, 1)}
    ${qtyBtn(24, 16)}
    ${qtyBtn(25, 64)}
    execute if score #canbuy ve.tmp matches 1 run function vanilla_economy:gui/item_buy with ${V}
    execute if score #locked ve.tmp matches 1 run function vanilla_economy:gui/item_locked with ${T} it
    execute if score #cansell ve.tmp matches 1 run function vanilla_economy:gui/item_sell with ${V}
    execute if score #cansell ve.tmp matches 1 if score #own ve.tmp matches 1.. run function vanilla_economy:gui/item_sellall
    ${BACK()}
  `);
  F('gui/item_show', `
    $data modify ${T} g.top[{Slot:4b}] set value {Slot:4b,id:"$(id)",count:1,components:$(tk)}
    $data modify ${T} g.top[{Slot:4b}].components merge value ${snbt({ 'minecraft:custom_data': { veco: byte(1), a: 'none', v: 0 }, 'minecraft:lore': [[L('Buy: '), L('$(bp)', 'gold'), L(' each')], [L('Sell: '), L('$(sp)', 'green'), L(' each')], [L('You carry: '), L('$(own)', 'white')]] })}
    ${put(22, tok(22, 'paper', 'none', { name: 'Amount: $(qty)', color: 'yellow', count: raw('$(qc)'), lore: [L('Use the red and green panes'), L('to change the amount.')] }))}
  `);
  F('gui/item_buy', put(38, tok(38, 'emerald_block', 'buy', { name: 'BUY $(qty)', color: 'green', lore: [[L('Cost: '), L('$(cost)', 'gold'), L(' coins')], [L('Wallet: '), L('$(bal)', 'yellow')]] })));
  F('gui/item_sell', put(42, tok(42, 'redstone_block', 'sell', { name: 'SELL $(qty)', color: 'red', lore: [[L('You get: '), L('$(gain)', 'green'), L(' coins')], [L('You carry: '), L('$(own)', 'white')]] })));
  F('gui/item_sellall', `
    scoreboard players operation #q ve.tmp = #own ve.tmp
    function vanilla_economy:gui/calc
    ${fmt('#total ve.tmp', 'allv')}
    function vanilla_economy:gui/item_sellall2 with ${V}
  `);
  F('gui/item_sellall2', put(40, tok(40, 'hopper', 'sellall', { name: 'SELL ALL $(own)', color: 'gold', lore: [[L('You get: '), L('$(allv)', 'green'), L(' coins')]] })));
  F('gui/item_locked', `
    $data modify ${V}.hint set from storage vanilla_economy:db keys[$(u)].hint
    function vanilla_economy:gui/item_locked2 with ${V}
  `);
  F('gui/item_locked2', put(38, tok(38, 'iron_bars', 'none', { name: 'Locked', color: 'red', lore: [[L('To buy this: '), L('$(hint)', 'white')]] })));

  // ---- feedback ----------------------------------------------------------------------------
  F('gui/say', `$title @s actionbar {text:"$(text)",color:"$(color)"}`);
  const fail = (text) => `function vanilla_economy:gui/fail {text:"${text}"}`;
  F('gui/fail', `
    $title @s actionbar {text:"$(text)",color:"red"}
    playsound minecraft:block.note_block.bass master @s ~ ~ ~ 0.7 0.7
  `);

  // ---- buying --------------------------------------------------------------------------------
  F('gui/buy', `
    function vanilla_economy:gui/load_cur
    execute unless data ${T} it run return 0
    scoreboard players operation #q ve.tmp = @s ve.qty
    function vanilla_economy:gui/calc
    execute if score #locked ve.tmp matches 1 run return run ${fail('This item is still locked.')}
    execute if score #canbuy ve.tmp matches 0 run return run ${fail('This item is not for sale.')}
    scoreboard players operation #amt ve.tmp = #cost ve.tmp
    execute unless function vanilla_economy:wallet/take run return run ${fail('You do not have enough coins.')}
    execute store result ${T} it.q int 1 run scoreboard players get #q ve.tmp
    function vanilla_economy:gui/give with ${T} it
    scoreboard players operation @s ve.nbuy += #q ve.tmp
    ${fmt('#cost ve.tmp', 'amt2')}
    function vanilla_economy:gui/bought with ${V}
    playsound minecraft:entity.experience_orb.pickup master @s ~ ~ ~ 0.5 1.3
  `);
  F('gui/give', '$give @s $(g) $(q)');
  F('gui/bought', `$title @s actionbar ${snbt([t('Bought for ', 'green'), t('$(amt2)', 'gold'), t(' coins', 'green')])}`);

  // ---- selling -------------------------------------------------------------------------------
  F('gui/sell', `
    scoreboard players operation #want ve.tmp = @s ve.qty
    function vanilla_economy:gui/sell_do
  `);
  F('gui/sell_all', `
    scoreboard players set #want ve.tmp ${MAX_QTY}
    function vanilla_economy:gui/sell_do
  `);
  // out: #sold, #paid
  F('gui/sell_do', `
    scoreboard players set #sold ve.tmp 0
    scoreboard players set #paid ve.tmp 0
    function vanilla_economy:gui/load_cur
    execute unless data ${T} it run return 0
    scoreboard players set #q ve.tmp 1
    function vanilla_economy:gui/calc
    execute if score #cansell ve.tmp matches 0 run return run ${fail('This item cannot be sold.')}
    function vanilla_economy:gui/own with ${T} it
    scoreboard players operation #q ve.tmp = #want ve.tmp
    execute if score #q ve.tmp > #own ve.tmp run scoreboard players operation #q ve.tmp = #own ve.tmp
    execute if score #q ve.tmp matches ..0 run return run ${fail('You carry none (enchanted, renamed or damaged ones do not count).')}
    function vanilla_economy:gui/calc
    execute if score #total ve.tmp matches ..0 run return run ${fail('That is worth less than 1 coin - sell more at once.')}
    execute store result ${T} it.q int 1 run scoreboard players get #q ve.tmp
    execute store result score #n ve.tmp run function vanilla_economy:gui/take with ${T} it
    execute if score #n ve.tmp matches ..0 run return run ${fail('Could not take the items.')}
    execute unless score #n ve.tmp = #q ve.tmp run function vanilla_economy:gui/sell_recount
    scoreboard players operation #amt ve.tmp = #total ve.tmp
    function vanilla_economy:wallet/add
    scoreboard players operation @s ve.nsold += #q ve.tmp
    scoreboard players operation #sold ve.tmp = #q ve.tmp
    scoreboard players operation #paid ve.tmp = #total ve.tmp
    ${fmt('#total ve.tmp', 'amt2')}
    function vanilla_economy:gui/sold with ${V}
    playsound minecraft:block.amethyst_block.chime master @s ~ ~ ~ 0.9 1.4
  `);
  F('gui/take', '$return run clear @s $(id)$(pr) $(q)');
  F('gui/sell_recount', `
    scoreboard players operation #q ve.tmp = #n ve.tmp
    function vanilla_economy:gui/calc
  `);
  F('gui/sold', `$title @s actionbar ${snbt([t('Sold for ', 'green'), t('$(amt2)', 'gold'), t(' coins', 'green')])}`);

  // ---- sell the backpack -----------------------------------------------------------------------
  // #exec 0 = just add it up, 1 = sell. Only untouched stacks in slots 9..35.
  F('gui/scan', `
    data modify ${T} inv set value []
    data modify ${T} inv set from entity @s Inventory
    data modify ${T} agg set value {}
    data modify ${T} aggl set value []
    execute if data ${T} inv[0] run function vanilla_economy:gui/scan_each
    scoreboard players set #invtotal ve.tmp 0
    scoreboard players set #invn ve.tmp 0
    execute if data ${T} aggl[0] run function vanilla_economy:gui/agg_each
  `);
  F('gui/scan_each', `
    data modify ${T} cur set from ${T} inv[0]
    data remove ${T} inv[0]
    execute store result score #slot ve.tmp run data get ${T} cur.Slot
    execute if score #slot ve.tmp matches 9..35 unless data ${T} cur.components run function vanilla_economy:gui/scan_item with ${T} cur
    execute if data ${T} inv[0] run function vanilla_economy:gui/scan_each
  `);
  F('gui/scan_item', `
    data remove ${T} a.i
    $data modify ${T} a.i set from storage vanilla_economy:db idx."$(id)"
    execute unless data ${T} a.i run return 0
    function vanilla_economy:gui/scan_add with ${T} a
    $execute if score #exec ve.tmp matches 1 run item replace entity @s container.$(Slot) with minecraft:air
  `);
  F('gui/scan_add', `
    scoreboard players set #c ve.tmp 0
    $execute store result score #c ve.tmp run data get ${T} agg.i$(i)
    $execute unless data ${T} agg.i$(i) run data modify ${T} aggl append value {i:$(i)}
    execute store result score #k ve.tmp run data get ${T} cur.count
    scoreboard players operation #c ve.tmp += #k ve.tmp
    $execute store result ${T} agg.i$(i) int 1 run scoreboard players get #c ve.tmp
  `);
  F('gui/agg_q', `$execute store result score #q ve.tmp run data get ${T} agg.i$(i)`);
  F('gui/agg_each', `
    data modify ${T} a.i set from ${T} aggl[0].i
    data remove ${T} aggl[0]
    data remove ${T} it
    function vanilla_economy:gui/load_item with ${T} a
    function vanilla_economy:gui/agg_q with ${T} a
    function vanilla_economy:gui/calc
    scoreboard players operation #invtotal ve.tmp += #total ve.tmp
    scoreboard players operation #invn ve.tmp += #q ve.tmp
    execute if data ${T} aggl[0] run function vanilla_economy:gui/agg_each
  `);
  F('gui/v_sell', `
    scoreboard players set #exec ve.tmp 0
    function vanilla_economy:gui/scan
    scoreboard players operation @s ve.ival = #invtotal ve.tmp
    scoreboard players operation @s ve.icnt = #invn ve.tmp
    ${fmt('#invtotal ve.tmp', 'invv')}
    ${num('#invn ve.tmp', 'invn')}
    function vanilla_economy:gui/v_sell2 with ${V}
    execute if score #invn ve.tmp matches 1.. run ${put(29, tok(29, 'lime_concrete', 'sellok', { name: 'Yes, sell it all', color: 'green' }))}
    ${put(33, tok(33, 'red_concrete', 'main', { name: 'Cancel', color: 'red' }))}
    ${BACK()}
  `);
  F('gui/v_sell2', put(13, tok(13, 'hopper', 'none', { name: 'Sell my backpack', color: 'gold', lore: [[L('$(invn)', 'white'), L(' items for '), L('$(invv)', 'green'), L(' coins')], L('Hotbar, armour and enchanted, renamed'), L('or damaged items are not included.')] })));
  F('gui/sell_inv', `
    scoreboard players set #exec ve.tmp 1
    function vanilla_economy:gui/scan
    scoreboard players set @s ve.view ${VIEW.MAIN}
    execute if score #invn ve.tmp matches 0 run return run ${fail('Nothing to sell in your backpack.')}
    scoreboard players operation #amt ve.tmp = #invtotal ve.tmp
    function vanilla_economy:wallet/add
    scoreboard players operation @s ve.nsold += #invn ve.tmp
    ${fmt('#invtotal ve.tmp', 'amt2')}
    function vanilla_economy:gui/sold with ${V}
    playsound minecraft:block.amethyst_block.chime master @s ~ ~ ~ 0.9 1.4
  `);

  ctx.gui = { VIEW, tok, half };
}
