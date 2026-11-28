// Builds the pack, boots the local 26.3 test server with it and runs checks:
//   1. the pack loads with no errors
//   2. every catalog entry is a valid item and its "plain stack" filter matches it
//   3. the shop chest: placing, every page of every category, clicks, buying, closing
//   4. wallet, price and activity-income maths
// A stand-in entity plays the player, so real inventories and the client's chest
// screen are not covered here - see PLAYTEST.md.
import { build } from '../build.mjs';
import { full, connect } from './server.mjs';

const fails = [];
let passes = 0;
const ok = (cond, what, detail = '') => { if (cond) passes++; else fails.push(`${what}${detail !== '' ? `  ->  ${String(detail).slice(0, 300)}` : ''}`); };

const { cat, pack } = await build({ quiet: true });
console.log(`Built: ${cat.items.length} items. Starting server...`);
const boot = await full();
ok(boot.ok, 'server starts with the pack');
ok(boot.errors.length === 0, 'no load errors', boot.errors.slice(0, 5).join(' | '));
if (!boot.ok) { console.log(fails.join('\n')); process.exit(1); }

const r = await connect();
const run = (c) => r.cmd(c);
const WHO = '@e[tag=tp,limit=1]';
const as = (fn) => run(`execute as ${WHO} at @s run function vanilla_economy:${fn}`);
const score = async (holder, obj) => { const m = (await run(`scoreboard players get ${holder} ${obj}`)).match(/has (-?\d+)/); return m ? Number(m[1]) : null; };
const setScore = (holder, obj, v) => run(`scoreboard players set ${holder} ${obj} ${v}`);
const count = async (cmd) => { const m = (await run(cmd)).match(/Count: (\d+)/); return m ? Number(m[1]) : 0; };
const BAD = /Failed to instantiate|caused error|Unknown function|Unknown or incomplete|Incorrect argument/;
const idx = (id) => cat.items.find((i) => i.id === id && !i.special).index;

// the stand-in faces south, so the chest halves land here
const TOP = '0 101 1';
const BOT = '-1 101 1';
const posOf = (g) => (g < 27 ? TOP : BOT);
const slotsFull = async () => (await count(`execute if data block ${TOP} Items[]`)) === 27 && (await count(`execute if data block ${BOT} Items[]`)) === 27;
const tokens = async (a) => (await count(`execute if data block ${TOP} Items[{components:{"minecraft:custom_data":{a:"${a}"}}}]`)) + (await count(`execute if data block ${BOT} Items[{components:{"minecraft:custom_data":{a:"${a}"}}}]`));
const tick = async (label) => { const out = await as('gui/tick'); ok(!BAD.test(out), `${label}: tick runs`, out.slice(-300)); };
// taking the token out of GUI slot g is a click
async function click(g, label) {
  await run(`item replace block ${posOf(g)} container.${g % 27} with minecraft:air`);
  await tick(label);
  if ((await score(WHO, 've.open')) === 1) ok(await slotsFull(), `${label}: chest is refilled`);
}
async function view(label) {
  const out = await as('gui/view');
  ok(!BAD.test(out), `${label}: view builds`, out.slice(-300));
  ok(await slotsFull(), `${label}: all 54 slots filled`);
}

// ---- setup -----------------------------------------------------------------------------
await run('forceload add 0 0');
await run('kill @e[tag=tp]');
await run('kill @e[type=minecraft:marker]');
await run('kill @e[type=minecraft:item]');
await run('fill -4 99 -4 4 105 4 minecraft:air');
await run('setblock 3 100 3 minecraft:chest');
await run('summon minecraft:armor_stand 0.5 100 0.5 {Tags:["tp"],NoGravity:1b,Rotation:[0f,0f]}');
await run(`execute as ${WHO} run function vanilla_economy:player/first_join`);
ok((await score(WHO, 've.bal')) === 250, 'new player starts with 250 coins');

// ---- catalog -----------------------------------------------------------------------------
console.log('Checking every catalog item...');
ok((await count('execute if data storage vanilla_economy:db items[]')) === cat.items.length, 'database holds every item');
let badItems = 0;
for (const it of cat.items) {
  const put = await run(`item replace block 3 100 3 container.0 with ${it.give} 1`);
  if (!/Replaced/.test(put)) { badItems++; ok(false, `item ${it.sid || it.id} can be created`, put); continue; }
  if (it.special) continue;
  if (!/Test passed/.test(await run(`execute if items block 3 100 3 container.0 minecraft:${it.id}${it.pred}`))) { badItems++; ok(false, `plain filter matches ${it.id}`); }
}
ok(badItems === 0, `all ${cat.items.length} items valid`);
passes += cat.items.length;
const sword = cat.items.find((i) => i.id === 'diamond_sword');
await run('item replace block 3 100 3 container.0 with minecraft:diamond_sword[minecraft:enchantments={"minecraft:sharpness":1}] 1');
ok(/Test failed/.test(await run(`execute if items block 3 100 3 container.0 minecraft:diamond_sword${sword.pred}`)), 'enchanted sword is not a plain stack');
await run('item replace block 3 100 3 container.0 with minecraft:diamond_sword[minecraft:damage=5] 1');
ok(/Test failed/.test(await run(`execute if items block 3 100 3 container.0 minecraft:diamond_sword${sword.pred}`)), 'damaged sword is not a plain stack');

// ---- formatting and wallet ---------------------------------------------------------------
const fmtOf = async (fn, n) => { await setScore('#fmt', 've.tmp', n); await run(`function vanilla_economy:lib/${fn}`); return ((await run('data get storage vanilla_economy:tmp fmt')).match(/"([^"]*)"/) || [])[1]; };
ok((await fmtOf('fmt', 1234567)) === '1,234,567', 'fmt 1,234,567');
ok((await fmtOf('fmt', 1005)) === '1,005', 'fmt 1,005');
ok((await fmtOf('fmt_milli', 500)) === '0.5', 'fmt_milli 0.5');
ok((await fmtOf('fmt_milli', 1250000)) === '1,250', 'fmt_milli 1,250');
await setScore('#amt', 've.tmp', 300);
await as('wallet/take');
ok((await score(WHO, 've.bal')) === 250, 'cannot spend more than the wallet holds');
await setScore(WHO, 've.bal', 1999999990);
await setScore('#amt', 've.tmp', 500);
await as('wallet/add');
ok((await score(WHO, 've.bal')) === 2000000000, 'wallet is capped');

// ---- shop chest ------------------------------------------------------------------------------
console.log('Testing the shop chest...');
await setScore('#prog', 've.cfg', 0);
await setScore(WHO, 've.bal', 100000);
await as('gui/open');
ok((await score(WHO, 've.open')) === 1, 'shop opens');
ok(/passed/.test(await run(`execute if block ${TOP} minecraft:chest[type=right]`)) && /passed/.test(await run(`execute if block ${BOT} minecraft:chest[type=left]`)), 'a double chest is placed in front');
ok(await slotsFull(), 'main view fills all 54 slots');
ok((await tokens('cat')) === cat.cats.length, 'every category has a button', await tokens('cat'));

// every category, every page
for (const c of cat.cats) {
  await setScore(WHO, 've.view', 1);
  await setScore(WHO, 've.cat', c.index);
  await view(`category ${c.name}`);
  ok((await tokens('sub')) === c.subs.length, `category ${c.name} lists its sub-categories`, await tokens('sub'));
}
for (const s of cat.subs) {
  for (let p = 0; p < s.pages.length; p++) {
    await setScore(WHO, 've.view', 2);
    await setScore(WHO, 've.sub', s.index);
    await setScore(WHO, 've.pg', p);
    await view(`${s.key} page ${p + 1}`);
    const n = await tokens('item');
    ok(n === s.pages[p].length, `${s.key} page ${p + 1} shows ${s.pages[p].length} items`, n);
  }
}
// locked rows build too
await setScore('#prog', 've.cfg', 1);
await setScore(WHO, 've.sub', cat.subs.find((s) => s.key === 'ores.materials').index);
await setScore(WHO, 've.pg', 0);
await view('list with locked items');
await setScore('#prog', 've.cfg', 0);

// clicking through: main -> Wood -> Oak -> first item
await setScore(WHO, 've.view', 0);
await view('main');
await click(10, 'click first category');
ok((await score(WHO, 've.view')) === 1 && (await score(WHO, 've.cat')) === 0, 'clicking a category opens it');
await click(10, 'click first sub-category');
ok((await score(WHO, 've.view')) === 2 && (await score(WHO, 've.sub')) === 0, 'clicking a sub-category opens its list');
await click(0, 'click first item');
ok((await score(WHO, 've.view')) === 3 && (await score(WHO, 've.item')) === cat.subs[0].pages[0][0].index, 'clicking an item opens it');
await click(45, 'back');
ok((await score(WHO, 've.view')) === 2, 'the arrow goes back to the list');
await click(1, 'click a filler-free slot');

// item screens of every kind
for (const pick of [idx('diamond'), idx('oak_slab'), idx('diamond_sword'), idx('dragon_egg'), cat.items.find((i) => i.sid === 'book_mending').index, cat.items.find((i) => i.sid === 'rocket_2').index, cat.items.find((i) => i.sid === 'potion_strong_healing').index]) {
  await setScore(WHO, 've.view', 3);
  await setScore(WHO, 've.item', pick);
  await setScore(WHO, 've.qty', 1);
  await view(`item screen #${pick}`);
}

// quantity and buying
await setScore(WHO, 've.item', idx('diamond'));
await setScore(WHO, 've.qty', 1);
await view('diamond');
await click(24, '+16');
ok((await score(WHO, 've.qty')) === 17, '+16 raises the amount to 17');
await click(21, '-1');
await click(19, '-64');
ok((await score(WHO, 've.qty')) === 1, 'the amount never drops below 1');
await click(23, '+1');
await click(23, '+1');
await click(23, '+1');
await click(23, '+1');
ok((await score(WHO, 've.qty')) === 5, 'amount is 5');
await setScore(WHO, 've.bal', 100000);
await click(38, 'buy');
ok((await score(WHO, 've.bal')) === 100000 - 5 * 320, 'buying 5 diamonds costs 1,600', await score(WHO, 've.bal'));
await setScore(WHO, 've.bal', 100);
await click(38, 'buy while poor');
ok((await score(WHO, 've.bal')) === 100, 'cannot buy without enough coins');
await setScore('#prog', 've.cfg', 1);
await setScore(WHO, 've.bal', 100000);
await view('locked diamond');
await click(38, 'buy locked');
ok((await score(WHO, 've.bal')) === 100000, 'a locked item cannot be bought');
await setScore('#prog', 've.cfg', 0);

// a stray item put into the chest is handed back, not eaten
await view('diamond');
await run(`item replace block ${TOP} container.2 with minecraft:golden_apple 3`);
await tick('stray item');
ok(await slotsFull(), 'the chest is restored after a stray item');
ok(/passed/.test(await run('execute if entity @e[type=minecraft:item,nbt={Item:{id:"minecraft:golden_apple",count:3}}]')), 'the stray item is dropped back out');
await run('kill @e[type=minecraft:item]');
// tokens can never be kept
await run(`summon minecraft:item 0.5 100 0.5 {Item:{id:"minecraft:diamond",count:1,components:{"minecraft:custom_data":{veco:1b}}}}`);
await tick('token on the ground');
ok(/failed/i.test(await run('execute if entity @e[type=minecraft:item]')), 'a dropped shop token is removed');

// sell screen, prices
await setScore(WHO, 've.view', 4);
await view('sell backpack');
// live refresh: a changed inventory signature redraws the page
ok(!BAD.test(await run(`execute if items entity ${WHO} inventory.* *`)), 'the inventory.* slot range parses');
ok((await score(WHO, 've.isig')) === 0, 'drawing a page stores the inventory signature', await score(WHO, 've.isig'));
await setScore(WHO, 've.isig', 12345);
await as('gui/inv_watch');
ok((await score(WHO, 've.isig')) === 0 && await slotsFull(), 'a changed inventory redraws the page');
// the sell page re-checks its total every 10 ticks
await setScore(WHO, 've.ival', 999);
await setScore(WHO, 've.rt', 9);
await as('gui/inv_watch');
ok((await score(WHO, 've.ival')) === 0 && (await score(WHO, 've.rt')) === 0, 'a stale backpack total is redrawn', await score(WHO, 've.ival'));
await setScore(WHO, 've.rt', 3);
await as('gui/inv_watch');
ok((await score(WHO, 've.rt')) === 4, 'no re-check before 10 ticks');
await tick('tick on the sell page');
// item page: same watcher
await setScore(WHO, 've.view', 3);
await setScore(WHO, 've.item', idx('diamond'));
await view('item page for the watcher');
await setScore(WHO, 've.isig', 777);
await tick('tick on an item page after an inventory change');
ok((await score(WHO, 've.isig')) === 0, 'the item page redraws when the inventory changes');
await setScore(WHO, 've.view', 4);
await view('sell backpack again');
await run(`data modify storage vanilla_economy:tmp a.i set value ${idx('diamond')}`);
await run('function vanilla_economy:gui/load_item with storage vanilla_economy:tmp a');
await setScore('#q', 've.tmp', 10);
await as('gui/calc');
ok((await score('#total', 've.tmp')) === 1600, '10 diamonds sell for 1,600');
await run(`data modify storage vanilla_economy:tmp a.i set value ${idx('oak_slab')}`);
await run('function vanilla_economy:gui/load_item with storage vanilla_economy:tmp a');
await setScore('#q', 've.tmp', 64);
await as('gui/calc');
ok((await score('#total', 've.tmp')) === 32, '64 oak slabs sell for 32');
await run(`data modify storage vanilla_economy:tmp a.i set value ${idx('netherite_block')}`);
await run('function vanilla_economy:gui/load_item with storage vanilla_economy:tmp a');
await setScore('#q', 've.tmp', 2304);
await as('gui/calc');
ok((await score('#total', 've.tmp')) > 0 && (await score('#cost', 've.tmp')) > 0, 'no overflow on the most valuable item');

// closing
await setScore(WHO, 've.view', 0);
await view('main again');
await click(53, 'close button');
ok((await score(WHO, 've.open')) === 0, 'the close button closes the shop');
ok(/passed/.test(await run(`execute if block ${TOP} minecraft:air`)) && /passed/.test(await run(`execute if block ${BOT} minecraft:air`)), 'the chest is removed');
ok(/failed/i.test(await run('execute if entity @e[type=minecraft:marker,tag=ve.gui]')), 'no markers are left behind');
ok(/failed/i.test(await run('execute if entity @e[type=minecraft:item]')), 'nothing drops when the chest is removed');
// breaking the chest closes the shop
await as('gui/open');
await run(`setblock ${TOP} minecraft:air`);
await tick('chest broken');
ok((await score(WHO, 've.open')) === 0 && /passed/.test(await run(`execute if block ${BOT} minecraft:air`)), 'breaking the chest closes the shop cleanly');
await run('kill @e[type=minecraft:item]');
// no room
await run(`setblock ${TOP} minecraft:stone`);
await as('gui/open');
ok((await score(WHO, 've.open')) === 0 && /passed/.test(await run(`execute if block ${TOP} minecraft:stone`)), 'the shop never replaces existing blocks');
await run(`setblock ${TOP} minecraft:air`);
// other directions
for (const [rot, a, b] of [[90, '-1 101 0', '-1 101 -1'], [180, '0 101 -1', '1 101 -1'], [-90, '1 101 0', '1 101 1']]) {
  await run(`execute as ${WHO} at @s run tp @s ~ ~ ~ ${rot} 0`);
  await as('gui/open');
  ok(/passed/.test(await run(`execute if block ${a} minecraft:chest[type=right]`)) && /passed/.test(await run(`execute if block ${b} minecraft:chest[type=left]`)), `chest is placed in front when facing ${rot}`);
  await as('gui/close');
  ok(/passed/.test(await run(`execute if block ${a} minecraft:air`)) && /passed/.test(await run(`execute if block ${b} minecraft:air`)), `chest facing ${rot} is removed`);
}
await run(`execute as ${WHO} at @s run tp @s ~ ~ ~ 0 0`);

// ---- activity income ----------------------------------------------------------------------------
const objOf = (criteria) => pack.objectives.find((o) => o.criteria === criteria).name;
await setScore(WHO, 've.bal', 0);
await setScore(WHO, 've.frac', 0);
await setScore(WHO, objOf('minecraft.mined:minecraft.stone'), 25);
await as('income/scan');
ok((await score(WHO, 've.bal')) === 5, '25 stone pay 5 coins');
await setScore(WHO, objOf('minecraft.mined:minecraft.diamond_ore'), 2);
await setScore(WHO, objOf('minecraft.killed:minecraft.zombie'), 3);
await setScore(WHO, objOf('minecraft.mined:minecraft.oak_log'), 4);
await as('income/scan');
ok((await score(WHO, 've.bal')) === 5 + 80 + 18 + 4, '2 diamond ore + 3 zombies + 4 logs pay 102', await score(WHO, 've.bal'));
await setScore(WHO, 've.bal', 0);
await setScore(WHO, 've.fm0', 10);
await as('income/scan');
ok((await score(WHO, 've.bal')) === 0, 'breaking unripe wheat pays nothing');
await setScore(WHO, 've.fp0', 10);
await as('income/scan');
ok((await score(WHO, 've.bal')) === 10, '10 harvested wheat pay 10');
await setScore(WHO, 've.fm5', 1);
await setScore(WHO, 've.fp5', 1);
await setScore(WHO, 've.fu5', 1);
await as('income/scan');
ok((await score(WHO, 've.bal')) === 10, 're-placing and breaking a pumpkin pays nothing');
await setScore('#paypct', 've.cfg', 200);
await setScore(WHO, objOf('minecraft.mined:minecraft.stone'), 50);
await as('income/scan');
ok((await score(WHO, 've.bal')) === 30, 'the pay multiplier doubles income');
await setScore('#paypct', 've.cfg', 100);

// ---- report ----------------------------------------------------------------------------------------
r.close();
console.log(`\n${passes} checks passed, ${fails.length} failed.`);
if (fails.length) { console.log(fails.slice(0, 40).map((f) => `  FAIL  ${f}`).join('\n')); process.exitCode = 1; }
