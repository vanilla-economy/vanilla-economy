// Activity income: everyone is paid automatically for mining, digging,
// chopping, harvesting, breeding, fishing and killing monsters.
// Pay is in tenths of a coin, read from vanilla statistics twice a second.
import { t, COIN, snbt } from '../lib/kit.mjs';

const T = 'storage vanilla_economy:tmp';

// [tenths of a coin, ids...]
export const PAY = {
  mined: [
    [1, 'dirt grass_block coarse_dirt podzol rooted_dirt mud netherrack'],
    [2, 'stone deepslate granite diorite andesite tuff calcite sandstone red_sandstone basalt blackstone end_stone dripstone_block sand red_sand gravel soul_sand soul_soil snow_block mycelium'],
    [6, 'clay'],
    [10, 'oak_log spruce_log birch_log jungle_log acacia_log dark_oak_log mangrove_log cherry_log pale_oak_log poplar_log crimson_stem warped_stem'],
    [30, 'obsidian amethyst_cluster'],
  ],
  // ores pay nothing while a Silk Touch tool is held (the ore block could be placed again)
  ores: [
    [30, 'coal_ore deepslate_coal_ore copper_ore deepslate_copper_ore'],
    [40, 'nether_quartz_ore nether_gold_ore'],
    [50, 'redstone_ore deepslate_redstone_ore'],
    [60, 'iron_ore deepslate_iron_ore'],
    [70, 'lapis_ore deepslate_lapis_ore'],
    [90, 'gold_ore deepslate_gold_ore'],
    [300, 'emerald_ore deepslate_emerald_ore'],
    [400, 'diamond_ore deepslate_diamond_ore'],
    [2000, 'ancient_debris'],
  ],
  killed: [
    [20, 'silverfish slime zombified_piglin'], [30, 'magma_cube'], [40, 'endermite'], [50, 'spider piglin vex'],
    [60, 'zombie husk drowned zombie_villager cave_spider guardian'], [70, 'skeleton stray bogged parched pillager'],
    [80, 'phantom hoglin'], [90, 'creeper'], [100, 'enderman blaze vindicator zoglin'], [120, 'witch wither_skeleton shulker'],
    [150, 'ghast breeze'], [200, 'piglin_brute'], [300, 'evoker ravager'], [2000, 'elder_guardian'],
    [5000, 'warden'], [10000, 'wither'], [20000, 'ender_dragon'],
  ],
  custom: [[20, 'animals_bred'], [80, 'fish_caught']],
  // [crop block, produce item, tenths]: paid per harvest that actually yielded produce
  crops: [
    ['wheat', 'wheat', 10], ['carrots', 'carrot', 8], ['potatoes', 'potato', 8], ['beetroots', 'beetroot', 10],
    ['melon', 'melon_slice', 12], ['pumpkin', 'pumpkin', 12], ['sugar_cane', 'sugar_cane', 5], ['cactus', 'cactus', 5],
    ['bamboo', 'bamboo', 2], ['nether_wart', 'nether_wart', 10], ['cocoa', 'cocoa_beans', 8],
  ],
};

export default function income(ctx) {
  const { pack, F, K, cat } = ctx;
  const van = cat.van;

  pack.objective('ve.frac');   // unpaid tenths
  pack.objective('ve.pend');   // coins earned since the last pop-up
  pack.objective('ve.jinc');   // lifetime activity income
  pack.hook('first_join', `
    scoreboard players set @s ve.frac 0
    scoreboard players set @s ve.pend 0
    scoreboard players set @s ve.jinc 0
  `);

  const scan = [];
  const reset = [];
  let n = 0;
  const add = (criteria, pay, silk) => {
    const obj = pack.objective(`ve.s${n}`, criteria);
    F(`income/st/${n}`, `
      scoreboard players operation #n ve.tmp = @s ${obj}
      scoreboard players set @s ${obj} 0
      ${silk ? 'execute if items entity @s weapon.mainhand *[minecraft:enchantments~[{enchantments:"minecraft:silk_touch"}]] run return 0' : ''}
      scoreboard players set #k ve.tmp ${pay}
      scoreboard players operation #n ve.tmp *= #k ve.tmp
      scoreboard players operation #jt ve.tmp += #n ve.tmp
    `);
    scan.push(`execute if score @s ${obj} matches 1.. run function vanilla_economy:income/st/${n}`);
    reset.push(`scoreboard players set @s ${obj} 0`);
    n++;
  };
  const each = (rows, fn) => { for (const [pay, ids] of rows) for (const id of ids.split(/\s+/)) fn(pay, id); };
  each(PAY.mined, (pay, id) => { if (van.blocks.has(id)) add(`minecraft.mined:minecraft.${id}`, pay, false); });
  each(PAY.ores, (pay, id) => { if (van.blocks.has(id)) add(`minecraft.mined:minecraft.${id}`, pay, true); });
  each(PAY.killed, (pay, id) => { if (van.entities.includes(id)) add(`minecraft.killed:minecraft.${id}`, pay, false); });
  each(PAY.custom, (pay, id) => { if (van.customStats.has(id)) add(`minecraft.custom:minecraft.${id}`, pay, false); });
  PAY.crops.forEach(([block, item, pay], c) => {
    if (!van.blocks.has(block) || !van.ids.includes(item)) return;
    const m = pack.objective(`ve.fm${c}`, `minecraft.mined:minecraft.${block}`);
    const p = pack.objective(`ve.fp${c}`, `minecraft.picked_up:minecraft.${item}`);
    const d = pack.objective(`ve.fd${c}`, `minecraft.dropped:minecraft.${item}`);
    const u = pack.objective(`ve.fu${c}`, `minecraft.used:minecraft.${item}`);
    const a = pack.objective(`ve.fa${c}`);
    const b = pack.objective(`ve.fb${c}`);
    // a = harvests not yet paid; b = produce gained (picked up - dropped - planted/placed).
    // Breaking unripe crops raises a but not b; re-placing and breaking a block cancels out.
    F(`income/crop/${c}`, `
      scoreboard players operation @s ${a} += @s ${m}
      scoreboard players operation @s ${b} += @s ${p}
      scoreboard players operation @s ${b} -= @s ${d}
      scoreboard players operation @s ${b} -= @s ${u}
      scoreboard players set @s ${m} 0
      scoreboard players set @s ${p} 0
      scoreboard players set @s ${d} 0
      scoreboard players set @s ${u} 0
      execute unless score @s ${a} matches 0..128 run scoreboard players set @s ${a} 128
      execute if score @s ${b} matches 129.. run scoreboard players set @s ${b} 128
      execute if score @s ${b} matches ..-17 run scoreboard players set @s ${b} -16
      scoreboard players operation #n ve.tmp = @s ${a}
      execute if score #n ve.tmp > @s ${b} run scoreboard players operation #n ve.tmp = @s ${b}
      execute if score #n ve.tmp matches ..0 run return 0
      scoreboard players operation @s ${a} -= #n ve.tmp
      scoreboard players operation @s ${b} -= #n ve.tmp
      scoreboard players set #k ve.tmp ${pay}
      scoreboard players operation #n ve.tmp *= #k ve.tmp
      scoreboard players operation #jt ve.tmp += #n ve.tmp
    `);
    scan.push(`function vanilla_economy:income/crop/${c}`);
    reset.push(`scoreboard players set @s ${m} 0`, `scoreboard players set @s ${p} 0`, `scoreboard players set @s ${d} 0`, `scoreboard players set @s ${u} 0`, `scoreboard players set @s ${a} 0`, `scoreboard players set @s ${b} 0`);
  });

  F('income/scan', `
    scoreboard players set #jt ve.tmp 0
    ${scan.join('\n')}
    execute if score #jt ve.tmp matches 1.. run function vanilla_economy:income/pay
  `);
  F('income/pay', `
    scoreboard players operation #jt ve.tmp *= #paypct ve.cfg
    scoreboard players operation #jt ve.tmp /= ${K(100)}
    scoreboard players operation #jt ve.tmp += @s ve.frac
    scoreboard players operation #amt ve.tmp = #jt ve.tmp
    scoreboard players operation #amt ve.tmp /= ${K(10)}
    scoreboard players operation @s ve.frac = #jt ve.tmp
    scoreboard players operation @s ve.frac %= ${K(10)}
    function vanilla_economy:wallet/add
    scoreboard players operation @s ve.jinc += #amt ve.tmp
    scoreboard players operation @s ve.pend += #amt ve.tmp
  `);
  // nothing is owed for what happened before the pack was installed / while offline counters ran
  F('income/reset', reset.join('\n'));
  pack.hook('first_join', 'function vanilla_economy:income/reset');
  pack.hook('t10', 'function vanilla_economy:income/scan');

  F('income/popup', `
    execute store result ${T} jp.amt int 1 run scoreboard players get @s ve.pend
    scoreboard players set @s ve.pend 0
    execute if score @s ve.open matches 1 run return 0
    function vanilla_economy:income/popup2 with ${T} jp
  `);
  F('income/popup2', `$title @s actionbar ${snbt([t('+$(amt) ', 'gold'), COIN])}`);
  pack.hook('second', 'execute if score @s ve.pend matches 1.. run function vanilla_economy:income/popup');

  ctx.income = { count: n };
}
