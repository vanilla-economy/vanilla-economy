// Hand-authored catalog data: what is excluded, what raw materials cost,
// which progression key gates what. Everything craftable is priced from its
// vanilla recipe by catalog.mjs, so only items without a sensible recipe
// need a number here.

export const COLORS = ['white', 'light_gray', 'gray', 'black', 'brown', 'red', 'orange', 'yellow', 'lime', 'green', 'cyan', 'light_blue', 'blue', 'purple', 'magenta', 'pink'];
export const WOODS = ['oak', 'spruce', 'birch', 'jungle', 'acacia', 'dark_oak', 'mangrove', 'cherry', 'pale_oak', 'poplar', 'bamboo', 'crimson', 'warped'];

// ---------------------------------------------------------------------------
// Items that never appear in the shop (creative-only, unobtainable, or items
// whose real instances always carry unique data).
// ---------------------------------------------------------------------------
export const EXCLUDE_IDS = new Set(`
air barrier bedrock light debug_stick knowledge_book jigsaw structure_block structure_void
command_block chain_command_block repeating_command_block command_block_minecart
test_block test_instance_block end_portal_frame reinforced_deepslate farmland dirt_path
petrified_oak_slab spawner trial_spawner vault budding_amethyst chorus_plant frogspawn
player_head written_book filled_map potion splash_potion lingering_potion tipped_arrow
enchanted_book firework_star firework_rocket suspicious_stew suspicious_sand suspicious_gravel
ominous_bottle goat_horn bundle
`.trim().split(/\s+/));

export const EXCLUDE_PATTERNS = [
  /_spawn_egg$/, /^infested_/, /_map$/, /copper_golem_statue$/, /_bundle$/,
];

// ---------------------------------------------------------------------------
// Base prices (buy price in coins). Sell price is a percentage of this.
// ---------------------------------------------------------------------------
export const BASE = {};
const P = (price, ids) => { for (const id of ids.trim().split(/\s+/)) BASE[id] = price; };

// Soil, stone and other bulk blocks
P(2, 'dirt cobblestone cobbled_deepslate netherrack snowball');
P(3, 'sand red_sand gravel granite diorite andesite tuff basalt blackstone mud pointed_dripstone');
P(4, 'grass_block rooted_dirt calcite end_stone clay_ball flint cinnabar sulfur sulfur_spike');
P(5, 'podzol');
P(6, 'ice soul_sand soul_soil moss_block pale_moss_block');
P(8, 'magma_block');
P(12, 'mycelium sculk');
P(4, 'sculk_vein');
P(40, 'gilded_blackstone');
P(60, 'obsidian');
P(120, 'crying_obsidian');
P(300, 'sponge sculk_sensor');
P(900, 'sculk_shrieker');
P(1500, 'sculk_catalyst');

// Ores (only obtainable with Silk Touch) and minerals
P(20, 'coal_ore deepslate_coal_ore copper_ore deepslate_copper_ore');
P(30, 'nether_quartz_ore');
P(50, 'nether_gold_ore');
P(60, 'iron_ore deepslate_iron_ore redstone_ore deepslate_redstone_ore');
P(80, 'lapis_ore deepslate_lapis_ore');
P(100, 'gold_ore deepslate_gold_ore');
P(300, 'emerald_ore deepslate_emerald_ore');
P(500, 'diamond_ore deepslate_diamond_ore');
P(2400, 'ancient_debris');
P(12, 'coal copper_ingot amethyst_shard');
P(10, 'raw_copper lapis_lazuli');
P(8, 'redstone glowstone_dust');
P(14, 'quartz');
P(36, 'raw_iron');
P(40, 'iron_ingot');
P(58, 'raw_gold');
P(64, 'gold_ingot');
P(120, 'emerald');
P(320, 'diamond');
P(6, 'resin_clump');
P(20, 'small_amethyst_bud');
P(30, 'medium_amethyst_bud');
P(40, 'large_amethyst_bud');
P(60, 'amethyst_cluster');

// Wood
P(8, 'oak_log spruce_log birch_log jungle_log acacia_log dark_oak_log mangrove_log cherry_log pale_oak_log poplar_log crimson_stem warped_stem');
P(2, 'bamboo');
P(3, 'oak_leaves spruce_leaves birch_leaves jungle_leaves acacia_leaves dark_oak_leaves mangrove_leaves cherry_leaves pale_oak_leaves azalea_leaves red_poplar_leaves orange_poplar_leaves yellow_poplar_leaves');
P(4, 'flowering_azalea_leaves mangrove_roots');
P(8, 'oak_sapling spruce_sapling birch_sapling jungle_sapling acacia_sapling dark_oak_sapling cherry_sapling pale_oak_sapling poplar_sapling mangrove_propagule');
P(10, 'azalea');
P(14, 'flowering_azalea');

// Plants
P(2, 'short_grass short_dry_grass wheat_seeds poisonous_potato');
P(3, 'fern tall_grass tall_dry_grass dead_bush bush seagrass kelp melon_slice beetroot_seeds nether_sprouts');
P(4, 'large_fern vine hanging_roots sweet_berries crimson_roots warped_roots');
P(5, 'glow_lichen cactus sugar_cane carrot potato beetroot weeping_vines twisting_vines');
P(5, 'dandelion poppy blue_orchid allium azure_bluet red_tulip orange_tulip white_tulip pink_tulip oxeye_daisy cornflower lily_of_the_valley wildflowers pink_petals leaf_litter');
P(6, 'wheat cocoa_beans glow_berries brown_mushroom red_mushroom brown_mushroom_block red_mushroom_block mushroom_stem crimson_nylium warped_nylium pale_hanging_moss red_shrub');
P(8, 'sunflower lilac rose_bush peony lily_pad cactus_flower crimson_fungus warped_fungus warped_wart_block shelf_mushroom');
P(10, 'nether_wart sea_pickle');
P(12, 'pumpkin apple big_dripleaf small_dripleaf firefly_bush');
P(14, 'chorus_fruit');
P(20, 'open_eyeblossom closed_eyeblossom');
P(30, 'shroomlight');
P(40, 'torchflower_seeds pitcher_pod golden_dandelion');
P(50, 'torchflower pitcher_plant');
P(60, 'spore_blossom chorus_flower');
P(80, 'wither_rose');

// Ocean
P(3, 'dead_tube_coral dead_brain_coral dead_bubble_coral dead_fire_coral dead_horn_coral dead_tube_coral_fan dead_brain_coral_fan dead_bubble_coral_fan dead_fire_coral_fan dead_horn_coral_fan dead_tube_coral_block dead_brain_coral_block dead_bubble_coral_block dead_fire_coral_block dead_horn_coral_block');
P(8, 'tube_coral brain_coral bubble_coral fire_coral horn_coral tube_coral_fan brain_coral_fan bubble_coral_fan fire_coral_fan horn_coral_fan');
P(12, 'tube_coral_block brain_coral_block bubble_coral_block fire_coral_block horn_coral_block');
P(10, 'prismarine_shard');
P(14, 'prismarine_crystals');
P(150, 'turtle_egg ochre_froglight verdant_froglight pearlescent_froglight');
P(250, 'nautilus_shell');
P(5000, 'heart_of_the_sea');

// Mob drops and animal products
P(2, 'rotten_flesh');
P(4, 'rabbit_hide');
P(5, 'feather');
P(6, 'bone string egg blue_egg brown_egg');
P(8, 'spider_eye ink_sac chicken');
P(10, 'white_wool mutton rabbit cod');
P(12, 'gunpowder honeycomb beef porkchop salmon');
P(14, 'slime_ball leather');
P(16, 'glow_ink_sac');
P(20, 'honey_bottle tropical_fish cobweb');
P(24, 'pufferfish');
P(25, 'armadillo_scute');
P(50, 'ender_pearl');
P(60, 'blaze_rod phantom_membrane turtle_scute rabbit_foot experience_bottle');
P(100, 'dragon_breath');
P(120, 'breeze_rod');
P(150, 'ghast_tear');
P(200, 'bee_nest trial_key');
P(300, 'disc_fragment_5 bell');
P(600, 'ominous_trial_key');
P(800, 'echo_shard');
P(1200, 'shulker_shell');
P(1500, 'sniffer_egg');
P(3000, 'totem_of_undying');
P(2500, 'trident wither_skeleton_skull');
P(8000, 'enchanted_golden_apple');
P(12000, 'heavy_core');
P(30000, 'elytra');
P(40000, 'nether_star');
P(50000, 'dragon_egg');
P(400, 'skeleton_skull zombie_head creeper_head piglin_head');
P(5000, 'dragon_head');

// Gear that only drops or generates as loot
P(100, 'chainmail_boots');
P(120, 'chainmail_helmet');
P(180, 'chainmail_leggings');
P(200, 'chainmail_chestplate');
P(150, 'copper_horse_armor copper_nautilus_armor');
P(300, 'iron_horse_armor iron_nautilus_armor');
P(400, 'golden_horse_armor golden_nautilus_armor');
P(1500, 'diamond_horse_armor diamond_nautilus_armor');

// Music discs
P(400, 'music_disc_13 music_disc_cat music_disc_blocks music_disc_chirp music_disc_far music_disc_mall music_disc_mellohi music_disc_stal music_disc_strad music_disc_ward music_disc_11 music_disc_wait');
P(1500, 'music_disc_otherside music_disc_pigstep music_disc_relic music_disc_precipice music_disc_creator music_disc_creator_music_box music_disc_tears music_disc_lava_chicken music_disc_bounce');

// Loot-only banner patterns and the netherite template
P(400, 'flow_banner_pattern guster_banner_pattern globe_banner_pattern piglin_banner_pattern');
P(3600, 'netherite_upgrade_smithing_template');

// Sell-only curiosities
P(600, 'chipped_anvil');
P(300, 'damaged_anvil');

// Prices by id pattern (checked after BASE, before recipes)
export const BASE_PATTERNS = [
  [/_pottery_sherd$/, 120],
  [/^silence_armor_trim_smithing_template$/, 3600],
  [/_armor_trim_smithing_template$/, 2400],
];

// ---------------------------------------------------------------------------
// Equivalences that are not crafting recipes: out = sum(inputs) + add.
// ---------------------------------------------------------------------------
export function extraRecipes(allIds) {
  const out = [];
  const has = (id) => allIds.has(id);
  for (const c of COLORS) out.push({ out: `${c}_concrete`, inputs: [`${c}_concrete_powder`], add: 0 });
  for (const id of allIds) {
    // stripping a log, scraping/oxidising copper: same value as the original
    if (id.startsWith('stripped_') && has(id.slice(9)) && /(_log|_stem|_block)$/.test(id)) out.push({ out: id, inputs: [id.slice(9)], add: 0 });
    const ox = id.match(/^(exposed|weathered|oxidized)_(.+)$/);
    if (ox) {
      const plain = ox[2] === 'copper' ? 'copper_block' : (has(ox[2]) ? ox[2] : (has(`copper_${ox[2]}`) ? `copper_${ox[2]}` : null));
      if (plain) out.push({ out: id, inputs: [plain], add: 0 });
    }
  }
  out.push({ out: 'wet_sponge', inputs: ['sponge'], add: 0 });
  out.push({ out: 'carved_pumpkin', inputs: ['pumpkin'], add: 0 });
  out.push({ out: 'water_bucket', inputs: ['bucket'], add: 2 });
  out.push({ out: 'lava_bucket', inputs: ['bucket'], add: 30 });
  out.push({ out: 'milk_bucket', inputs: ['bucket'], add: 10 });
  out.push({ out: 'powder_snow_bucket', inputs: ['bucket'], add: 10 });
  out.push({ out: 'cod_bucket', inputs: ['bucket', 'cod'], add: 10 });
  out.push({ out: 'salmon_bucket', inputs: ['bucket', 'salmon'], add: 10 });
  out.push({ out: 'tropical_fish_bucket', inputs: ['bucket', 'tropical_fish'], add: 10 });
  out.push({ out: 'pufferfish_bucket', inputs: ['bucket', 'pufferfish'], add: 10 });
  out.push({ out: 'tadpole_bucket', inputs: ['bucket'], add: 40 });
  out.push({ out: 'axolotl_bucket', inputs: ['bucket'], add: 300 });
  out.push({ out: 'sulfur_cube_bucket', inputs: ['bucket'], add: 200 });
  return out;
}

// Cost added per smelting/cooking operation (fuel).
export const FUEL_COST = 2;

// Ingredients that hand an item back when used in crafting.
export const REMAINDERS = {
  milk_bucket: 'bucket', water_bucket: 'bucket', lava_bucket: 'bucket', powder_snow_bucket: 'bucket',
  honey_bottle: 'glass_bottle', dragon_breath: 'glass_bottle',
};

// ---------------------------------------------------------------------------
// Progression keys. An item needs the highest-ranked key among its
// ingredients; keys below are assigned to raw materials and loot.
// ---------------------------------------------------------------------------
export const KEYS = [
  null,
  { id: 'iron', name: 'Iron Age', adv: 'minecraft:story/smelt_iron', hint: 'Smelt an iron ingot' },
  { id: 'diamond', name: 'Diamonds', adv: 'minecraft:story/mine_diamond', hint: 'Find a diamond' },
  { id: 'nether', name: 'Nether', adv: 'minecraft:story/enter_the_nether', hint: 'Enter the Nether' },
  { id: 'trials', name: 'Trial Chambers', adv: 'minecraft:adventure/minecraft_trials_edition', hint: 'Enter a Trial Chamber' },
  { id: 'netherite', name: 'Netherite', adv: 'minecraft:nether/obtain_ancient_debris', hint: 'Find ancient debris' },
  { id: 'end', name: 'The End', adv: 'minecraft:story/enter_the_end', hint: 'Enter the End' },
  { id: 'dragon', name: 'Dragon Slayer', adv: 'minecraft:end/kill_dragon', hint: 'Defeat the Ender Dragon' },
  { id: 'wither', name: 'Beacon', adv: 'minecraft:nether/create_beacon', hint: 'Build a full beacon' },
];
const K = Object.fromEntries(KEYS.map((k, i) => [k ? k.id : '', i]));

export const KEY_IDS = {};
const U = (key, ids) => { for (const id of ids.trim().split(/\s+/)) KEY_IDS[id] = K[key]; };
U('iron', 'raw_iron iron_ingot iron_ore deepslate_iron_ore chainmail_boots chainmail_helmet chainmail_leggings chainmail_chestplate iron_horse_armor iron_nautilus_armor bell');
U('diamond', 'diamond diamond_ore deepslate_diamond_ore diamond_horse_armor diamond_nautilus_armor totem_of_undying enchanted_golden_apple');
U('nether', 'netherrack soul_sand soul_soil quartz nether_quartz_ore nether_gold_ore glowstone_dust blaze_rod ghast_tear nether_wart crimson_stem warped_stem crimson_fungus warped_fungus crimson_roots warped_roots crimson_nylium warped_nylium warped_wart_block nether_sprouts weeping_vines twisting_vines shroomlight basalt blackstone gilded_blackstone magma_block piglin_head piglin_banner_pattern wither_skeleton_skull music_disc_pigstep');
U('trials', 'breeze_rod heavy_core trial_key ominous_trial_key flow_banner_pattern guster_banner_pattern music_disc_creator music_disc_creator_music_box music_disc_precipice flow_pottery_sherd guster_pottery_sherd scrape_pottery_sherd flow_armor_trim_smithing_template bolt_armor_trim_smithing_template');
U('netherite', 'ancient_debris netherite_upgrade_smithing_template');
U('end', 'end_stone chorus_fruit chorus_flower');
U('dragon', 'elytra shulker_shell dragon_head dragon_breath dragon_egg spire_armor_trim_smithing_template');
U('wither', 'nether_star');

// Never buyable (still sellable).
export const SELL_ONLY = new Set(['dragon_egg', 'chipped_anvil', 'damaged_anvil']);

// Goods that can become the daily "in demand" item: things you can farm or gather.
export const HOT_POOL = `
wheat carrot potato beetroot melon_slice pumpkin sugar_cane cactus bamboo kelp cocoa_beans nether_wart sweet_berries
apple egg feather leather beef porkchop chicken mutton rabbit cod salmon white_wool honeycomb
rotten_flesh bone string spider_eye gunpowder slime_ball ender_pearl blaze_rod
coal raw_copper raw_iron raw_gold redstone lapis_lazuli quartz amethyst_shard diamond emerald
oak_log spruce_log birch_log jungle_log acacia_log dark_oak_log cobblestone sand gravel clay_ball obsidian
`.trim().split(/\s+/);

// ---------------------------------------------------------------------------
// Curated buy-only entries that are an item id plus components.
// ---------------------------------------------------------------------------
export const ROCKETS = [
  { flight: 1, price: 8 },
  { flight: 2, price: 14 },
  { flight: 3, price: 20 },
];

// potion id, translate key suffix, price
export const POTIONS = [
  ['strong_healing', 'healing', 220],
  ['strong_regeneration', 'regeneration', 320],
  ['strong_strength', 'strength', 320],
  ['strong_swiftness', 'swiftness', 200],
  ['long_fire_resistance', 'fire_resistance', 260],
  ['long_night_vision', 'night_vision', 200],
  ['long_water_breathing', 'water_breathing', 220],
  ['long_invisibility', 'invisibility', 280],
  ['long_slow_falling', 'slow_falling', 300],
  ['strong_leaping', 'leaping', 180],
];

// Enchanted book pricing: price = BOOK_BASE * level factor * rarity factor.
export const BOOK_PRICES = {
  default: 700,
  mending: 9000, unbreaking: 2400, efficiency: 2400, fortune: 4200, silk_touch: 3600, looting: 3600,
  sharpness: 2600, protection: 2600, power: 2400, infinity: 3200, feather_falling: 1800,
  frost_walker: 2400, soul_speed: 2800, swift_sneak: 4500, wind_burst: 6000, density: 2800, breach: 2400,
  depth_strider: 1800, respiration: 1500, aqua_affinity: 1200, thorns: 1600, fire_aspect: 1500,
  flame: 1400, punch: 1200, knockback: 1000, sweeping_edge: 1400, smite: 1400, bane_of_arthropods: 900,
  blast_protection: 1000, fire_protection: 1000, projectile_protection: 1000, luck_of_the_sea: 1500, lure: 1200,
  loyalty: 1800, riptide: 2400, channeling: 1800, impaling: 1500, multishot: 1500, piercing: 1500, quick_charge: 1800,
  lunge: 2000,
};
