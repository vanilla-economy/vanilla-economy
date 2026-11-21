// Lean core for the simple edition: scoreboard setup, wallet, number
// formatting, player lifecycle, load / tick / uninstall.
import { t, COIN, snbt, V, fmt } from '../lib/kit.mjs';

export const CAP = 2000000000;

export default function base(ctx) {
  const { pack, F, K } = ctx;

  pack.objective('shop', 'trigger', 'Shop');
  pack.objective('balance', 'trigger', 'Balance');
  pack.objective('ve.c');
  pack.objective('ve.cfg');
  pack.objective('ve.tmp');
  pack.objective('ve.pid');
  pack.objective('ve.bal', 'dummy', 'Coins');
  pack.objective('ve.left', 'minecraft.custom:minecraft.leave_game');
  pack.objective('ve.earn');
  pack.objective('ve.spent');

  pack.setting('start', 250);     // coins for a new player
  pack.setting('sellpct', 50);    // selling pays this % of the buy price
  pack.setting('prog', 1);        // 1 = rare items unlock with progression
  pack.setting('paypct', 100);    // activity income multiplier, %

  // ---- number formatting: #fmt ve.tmp -> storage vanilla_economy:tmp fmt ("1,234,567") ----
  F('lib/fmt', `
    execute if score #fmt ve.tmp matches ..-1 run scoreboard players set #fmt ve.tmp 0
    scoreboard players operation #f.u ve.tmp = #fmt ve.tmp
    scoreboard players operation #f.u ve.tmp %= ${K(1000)}
    scoreboard players operation #f.k ve.tmp = #fmt ve.tmp
    scoreboard players operation #f.k ve.tmp /= ${K(1000)}
    scoreboard players operation #f.m ve.tmp = #f.k ve.tmp
    scoreboard players operation #f.m ve.tmp /= ${K(1000)}
    scoreboard players operation #f.k ve.tmp %= ${K(1000)}
    scoreboard players operation #f.b ve.tmp = #f.m ve.tmp
    scoreboard players operation #f.b ve.tmp /= ${K(1000)}
    scoreboard players operation #f.m ve.tmp %= ${K(1000)}
    execute store result storage vanilla_economy:tmp f.u int 1 run scoreboard players get #f.u ve.tmp
    execute store result storage vanilla_economy:tmp f.k int 1 run scoreboard players get #f.k ve.tmp
    execute store result storage vanilla_economy:tmp f.m int 1 run scoreboard players get #f.m ve.tmp
    execute store result storage vanilla_economy:tmp f.b int 1 run scoreboard players get #f.b ve.tmp
    data modify storage vanilla_economy:tmp f.up set value ""
    execute if score #f.u ve.tmp matches ..99 run data modify storage vanilla_economy:tmp f.up set value "0"
    execute if score #f.u ve.tmp matches ..9 run data modify storage vanilla_economy:tmp f.up set value "00"
    data modify storage vanilla_economy:tmp f.kp set value ""
    execute if score #f.k ve.tmp matches ..99 run data modify storage vanilla_economy:tmp f.kp set value "0"
    execute if score #f.k ve.tmp matches ..9 run data modify storage vanilla_economy:tmp f.kp set value "00"
    data modify storage vanilla_economy:tmp f.mp set value ""
    execute if score #f.m ve.tmp matches ..99 run data modify storage vanilla_economy:tmp f.mp set value "0"
    execute if score #f.m ve.tmp matches ..9 run data modify storage vanilla_economy:tmp f.mp set value "00"
    execute if score #fmt ve.tmp matches ..999 run return run function vanilla_economy:lib/fmt1 with storage vanilla_economy:tmp f
    execute if score #fmt ve.tmp matches ..999999 run return run function vanilla_economy:lib/fmt2 with storage vanilla_economy:tmp f
    execute if score #fmt ve.tmp matches ..999999999 run return run function vanilla_economy:lib/fmt3 with storage vanilla_economy:tmp f
    function vanilla_economy:lib/fmt4 with storage vanilla_economy:tmp f
  `);
  F('lib/fmt1', '$data modify storage vanilla_economy:tmp fmt set value "$(u)"');
  F('lib/fmt2', '$data modify storage vanilla_economy:tmp fmt set value "$(k),$(up)$(u)"');
  F('lib/fmt3', '$data modify storage vanilla_economy:tmp fmt set value "$(m),$(kp)$(k),$(up)$(u)"');
  F('lib/fmt4', '$data modify storage vanilla_economy:tmp fmt set value "$(b),$(mp)$(m),$(kp)$(k),$(up)$(u)"');
  // milli-coins -> "0.5", "9.2", "1,250"
  F('lib/fmt_milli', `
    execute if score #fmt ve.tmp matches 10000.. run return run function vanilla_economy:lib/fmt_coins
    scoreboard players operation #f.w ve.tmp = #fmt ve.tmp
    scoreboard players operation #f.w ve.tmp /= ${K(1000)}
    scoreboard players operation #f.d ve.tmp = #fmt ve.tmp
    scoreboard players operation #f.d ve.tmp %= ${K(1000)}
    scoreboard players operation #f.d ve.tmp /= ${K(100)}
    execute store result storage vanilla_economy:tmp f.w int 1 run scoreboard players get #f.w ve.tmp
    execute store result storage vanilla_economy:tmp f.d int 1 run scoreboard players get #f.d ve.tmp
    execute if score #f.d ve.tmp matches 0 if score #f.w ve.tmp matches 1.. run return run function vanilla_economy:lib/fmt_w with storage vanilla_economy:tmp f
    function vanilla_economy:lib/fmt_wd with storage vanilla_economy:tmp f
  `);
  F('lib/fmt_coins', `
    scoreboard players operation #fmt ve.tmp /= ${K(1000)}
    function vanilla_economy:lib/fmt
  `);
  F('lib/fmt_w', '$data modify storage vanilla_economy:tmp fmt set value "$(w)"');
  F('lib/fmt_wd', '$data modify storage vanilla_economy:tmp fmt set value "$(w).$(d)"');

  // ---- wallet (run as the player; amount in #amt ve.tmp) ---------------------------
  F('wallet/add', `
    execute if score #amt ve.tmp matches ..0 run return 0
    scoreboard players operation @s ve.bal += #amt ve.tmp
    execute unless score @s ve.bal matches 0..${CAP} run scoreboard players set @s ve.bal ${CAP}
    scoreboard players operation @s ve.earn += #amt ve.tmp
    execute unless score @s ve.earn matches 0..${CAP} run scoreboard players set @s ve.earn ${CAP}
    return 1
  `);
  F('wallet/take', `
    execute if score #amt ve.tmp matches ..-1 run return fail
    execute if score @s ve.bal < #amt ve.tmp run return fail
    scoreboard players operation @s ve.bal -= #amt ve.tmp
    scoreboard players operation @s ve.spent += #amt ve.tmp
    execute unless score @s ve.spent matches 0..${CAP} run scoreboard players set @s ve.spent ${CAP}
    return 1
  `);
  // for other packs, command blocks and admins (run as a player)
  F('api/give', `
    $scoreboard players set #amt ve.tmp $(amount)
    function vanilla_economy:wallet/add
  `);
  F('api/take', `
    $scoreboard players set #amt ve.tmp $(amount)
    return run function vanilla_economy:wallet/take
  `);
  F('api/balance', 'return run scoreboard players get @s ve.bal');

  // ---- players ------------------------------------------------------------------------
  F('player/enable', `
    scoreboard players enable @s shop
    scoreboard players enable @s balance
  `);
  const click = (label, cmd, tip) => t(label, 'green', { click_event: { action: 'run_command', command: cmd }, hover_event: { action: 'show_text', value: tip } });
  F('player/first_join', `
    scoreboard players add #pid ve.cfg 1
    scoreboard players operation @s ve.pid = #pid ve.cfg
    scoreboard players operation @s ve.bal = #start ve.cfg
    execute if score @s currency matches 1.. run scoreboard players operation @s ve.bal = @s currency
    scoreboard players set @s ve.earn 0
    scoreboard players set @s ve.spent 0
    scoreboard players set @s ve.left 0
    function vanilla_economy:player/hook_first_join
    function vanilla_economy:player/enable
    tellraw @s ${snbt([t('\n'), t('Vanilla Economy ', 'gold', { bold: true }), t(`v${pack.version}`, 'yellow'), t(' - you earn coins by mining, farming, chopping, fishing and fighting.\n', 'gray'), t('Open the shop: ', 'gray'), click('[/trigger shop]', '/trigger shop', 'Puts the shop chest in front of you'), t('   Wallet: ', 'gray'), click('[/trigger balance]', '/trigger balance', 'Shows your coins'), t('\n')])}
  `);
  F('player/rejoin', `
    scoreboard players set @s ve.left 0
    function vanilla_economy:player/hook_join
    function vanilla_economy:player/enable
  `);
  F('ui/balance', `
    scoreboard players set @s balance 0
    scoreboard players enable @s balance
    ${fmt('@s ve.bal', 'bal')}
    function vanilla_economy:ui/balance_line with ${V}
  `);
  F('ui/balance_line', `$tellraw @s ${snbt([t('[Economy] ', 'gold'), t('Wallet: ', 'gray'), COIN, t(' $(bal)', 'gold')])}`);

  // pause-menu / Quick Actions shortcut
  const jb = (label, color, command) => ({ label: { text: label, color }, width: 200, action: { type: 'run_command', command } });
  pack.json('data/vanilla_economy/dialog/menu.json', {
    type: 'minecraft:multi_action',
    title: { text: 'Economy', color: 'gold', bold: true },
    external_title: { text: 'Economy' },
    body: [{ type: 'minecraft:plain_message', contents: { text: 'The shop chest appears in front of you - right-click it.', color: 'gray' } }],
    pause: false, after_action: 'close', columns: 1,
    actions: [jb('Open / close the shop', 'green', 'trigger shop'), jb('Show my wallet', 'yellow', 'trigger balance')],
    exit_action: { label: { text: 'Close' }, width: 200 },
  });
  pack.json('data/minecraft/tags/dialog/pause_screen_additions.json', { values: ['vanilla_economy:menu'] });
  pack.json('data/minecraft/tags/dialog/quick_actions.json', { values: ['vanilla_economy:menu'] });
}

export function finalize(ctx) {
  const { pack, F } = ctx;
  for (const f of ctx.finalizers) f();
  const hookFn = (name, lines) => F(name, lines.length ? lines.join('\n') : '# (nothing registered)');
  hookFn('player/hook_first_join', pack.hooks.first_join);
  hookFn('player/hook_join', pack.hooks.join);

  const objLine = (o) => `scoreboard objectives add ${o.name} ${o.criteria}${o.display ? ` ${snbt(o.display)}` : ''}`;
  ctx.consts.add(10); ctx.consts.add(20);
  F('load', `
    ${pack.objectives.map(objLine).join('\n')}
    ${[...ctx.consts].sort((a, b) => a - b).map((n) => `scoreboard players set #${n} ve.c ${n}`).join('\n')}
    ${pack.config.map((c) => `execute unless score #${c.key} ve.cfg = #${c.key} ve.cfg run scoreboard players set #${c.key} ve.cfg ${c.def}`).join('\n')}
    ${pack.hooks.load.join('\n')}
    data modify storage vanilla_economy:state build set value "${pack.stamp}"
  `);
  pack.json('data/minecraft/tags/function/load.json', { values: ['vanilla_economy:load'] });
  F('tick', `
    execute as @a unless score @s ve.pid matches 1.. run function vanilla_economy:player/first_join
    execute as @a[scores={ve.left=1..}] at @s run function vanilla_economy:player/rejoin
    execute as @a[scores={balance=1..}] run function vanilla_economy:ui/balance
    scoreboard players set @a[scores={shop=..-1}] shop 0
    scoreboard players set @a[scores={balance=..-1}] balance 0
    ${pack.hooks.tick.join('\n')}
    scoreboard players add #tick ve.tmp 1
    scoreboard players operation #m10 ve.tmp = #tick ve.tmp
    scoreboard players operation #m10 ve.tmp %= #10 ve.c
    execute if score #m10 ve.tmp matches 0 as @a run function vanilla_economy:tick/t10
    scoreboard players operation #m20 ve.tmp = #tick ve.tmp
    scoreboard players operation #m20 ve.tmp %= #20 ve.c
    execute if score #m20 ve.tmp matches 0 as @a at @s run function vanilla_economy:tick/second
  `);
  hookFn('tick/t10', pack.hooks.t10);
  F('tick/second', `
    function vanilla_economy:player/enable
    ${pack.hooks.second.join('\n')}
  `);
  pack.json('data/minecraft/tags/function/tick.json', { values: ['vanilla_economy:tick'] });
  F('uninstall', `
    ${pack.hooks.uninstall.join('\n')}
    ${pack.objectives.map((o) => `scoreboard objectives remove ${o.name}`).join('\n')}
    data remove storage vanilla_economy:db items
    data remove storage vanilla_economy:db idx
    data remove storage vanilla_economy:db subs
    data remove storage vanilla_economy:db keys
    data remove storage vanilla_economy:db ver
    data remove storage vanilla_economy:state build
    data remove storage vanilla_economy:gui s
    tellraw @a ${snbt([t('[Economy] ', 'gold'), t('All economy data was removed. Delete the data pack from the world now, or it sets itself up again on the next reload.', 'gray')])}
  `);

  const missing = [];
  for (const [name, text] of pack.functions) {
    for (const m of text.matchAll(/function vanilla_economy:([a-z0-9_/]+)/g)) if (!pack.functions.has(m[1])) missing.push(`${name} -> vanilla_economy:${m[1]}`);
  }
  return { missing };
}
