// Shop categories, sub-categories and the rules that sort every item into one.
import { COLORS, WOODS } from './data.mjs';

const WOOD_NAMES = { oak: 'Oak', spruce: 'Spruce', birch: 'Birch', jungle: 'Jungle', acacia: 'Acacia', dark_oak: 'Dark Oak', mangrove: 'Mangrove', cherry: 'Cherry', pale_oak: 'Pale Oak', poplar: 'Poplar', bamboo: 'Bamboo', crimson: 'Crimson', warped: 'Warped' };
const WOOD_ICONS = { bamboo: 'bamboo_block', crimson: 'crimson_stem', warped: 'warped_stem' };

export const CATS = [
  { key: 'wood', name: 'Wood', icon: 'oak_log', subs: WOODS.map((w) => ({ key: `wood.${w}`, name: WOOD_NAMES[w], icon: WOOD_ICONS[w] || `${w}_log` })) },
  { key: 'stone', name: 'Stone & Masonry', icon: 'stone_bricks', subs: [
    { key: 'stone.stone', name: 'Stone & Cobblestone', icon: 'stone' },
    { key: 'stone.deepslate', name: 'Deepslate & Tuff', icon: 'deepslate' },
    { key: 'stone.igneous', name: 'Granite, Diorite & Andesite', icon: 'granite' },
    { key: 'stone.sandstone', name: 'Sandstone', icon: 'sandstone' },
    { key: 'stone.bricks', name: 'Bricks, Mud & Resin', icon: 'bricks' },
    { key: 'stone.nether', name: 'Blackstone & Nether Brick', icon: 'polished_blackstone_bricks' },
    { key: 'stone.quartz', name: 'Quartz & Prismarine', icon: 'quartz_block' },
    { key: 'stone.end', name: 'End Stone & Purpur', icon: 'purpur_block' },
    { key: 'stone.sulfur', name: 'Sulfur & Cinnabar', icon: 'sulfur_bricks' },
    { key: 'stone.copper', name: 'Copper', icon: 'copper_block' },
    { key: 'stone.waxed', name: 'Waxed Copper', icon: 'waxed_cut_copper' },
  ] },
  { key: 'color', name: 'Colored Blocks', icon: 'red_wool', subs: [
    { key: 'color.wool', name: 'Wool & Carpets', icon: 'white_wool' },
    { key: 'color.concrete', name: 'Concrete', icon: 'light_blue_concrete' },
    { key: 'color.terracotta', name: 'Terracotta', icon: 'orange_terracotta' },
    { key: 'color.glass', name: 'Glass', icon: 'glass' },
    { key: 'color.beds', name: 'Beds, Banners & Cushions', icon: 'red_bed' },
    { key: 'color.dyes', name: 'Dyes & Candles', icon: 'red_dye' },
  ] },
  { key: 'nature', name: 'Nature', icon: 'grass_block', subs: [
    { key: 'nature.soil', name: 'Soil, Sand & Ice', icon: 'dirt' },
    { key: 'nature.flowers', name: 'Flowers', icon: 'poppy' },
    { key: 'nature.plants', name: 'Plants & Moss', icon: 'fern' },
    { key: 'nature.fungi', name: 'Mushrooms & Fungi', icon: 'red_mushroom' },
    { key: 'nature.ocean', name: 'Ocean', icon: 'brain_coral' },
    { key: 'nature.caves', name: 'Caves & Deep Dark', icon: 'amethyst_cluster' },
    { key: 'nature.nether', name: 'Nether & End Terrain', icon: 'netherrack' },
  ] },
  { key: 'ores', name: 'Ores & Minerals', icon: 'diamond', subs: [
    { key: 'ores.materials', name: 'Ingots & Gems', icon: 'iron_ingot' },
    { key: 'ores.ores', name: 'Ore Blocks', icon: 'iron_ore' },
    { key: 'ores.blocks', name: 'Mineral Blocks', icon: 'gold_block' },
  ] },
  { key: 'farm', name: 'Food & Farming', icon: 'wheat', subs: [
    { key: 'farm.crops', name: 'Crops & Seeds', icon: 'wheat_seeds' },
    { key: 'farm.food', name: 'Food', icon: 'bread' },
    { key: 'farm.animals', name: 'Animal Products', icon: 'leather' },
    { key: 'farm.buckets', name: 'Buckets & Fish', icon: 'water_bucket' },
  ] },
  { key: 'drops', name: 'Mob Drops & Treasure', icon: 'ender_pearl', subs: [
    { key: 'drops.mobs', name: 'Mob Drops', icon: 'bone' },
    { key: 'drops.treasure', name: 'Treasure & Heads', icon: 'totem_of_undying' },
    { key: 'drops.discs', name: 'Music Discs', icon: 'music_disc_cat' },
    { key: 'drops.sherds', name: 'Pottery Sherds', icon: 'angler_pottery_sherd' },
    { key: 'drops.templates', name: 'Templates & Patterns', icon: 'netherite_upgrade_smithing_template' },
  ] },
  { key: 'gear', name: 'Tools & Combat', icon: 'iron_pickaxe', subs: [
    { key: 'gear.tools', name: 'Tools', icon: 'iron_pickaxe' },
    { key: 'gear.weapons', name: 'Weapons & Ammo', icon: 'iron_sword' },
    { key: 'gear.armor', name: 'Armor', icon: 'iron_chestplate' },
    { key: 'gear.mounts', name: 'Mounts & Travel', icon: 'saddle' },
    { key: 'gear.books', name: 'Enchanted Books', icon: 'enchanted_book' },
  ] },
  { key: 'redstone', name: 'Redstone & Rails', icon: 'redstone', subs: [
    { key: 'redstone.parts', name: 'Redstone Components', icon: 'repeater' },
    { key: 'redstone.rails', name: 'Rails & Minecarts', icon: 'rail' },
  ] },
  { key: 'home', name: 'Functional & Decor', icon: 'crafting_table', subs: [
    { key: 'home.work', name: 'Workstations', icon: 'crafting_table' },
    { key: 'home.storage', name: 'Storage', icon: 'chest' },
    { key: 'home.light', name: 'Lighting', icon: 'lantern' },
    { key: 'home.decor', name: 'Decoration', icon: 'painting' },
    { key: 'home.brewing', name: 'Brewing & Potions', icon: 'brewing_stand' },
    { key: 'home.misc', name: 'Materials & Misc', icon: 'stick' },
  ] },
];

const colorRe = new RegExp(`^(${[...COLORS].sort((a, b) => b.length - a.length).join('|')})_`);
const woodRe = new RegExp(`^(stripped_)?(${[...WOODS].sort((a, b) => b.length - a.length).join('|')})_`);
const set = (s) => new Set(s.trim().split(/\s+/));

const S = {
  tools: set('shears flint_and_steel fishing_rod brush spyglass compass recovery_compass clock lead name_tag carrot_on_a_stick warped_fungus_on_a_stick bone_meal'),
  weapons: set('bow crossbow trident mace shield arrow spectral_arrow wind_charge totem_of_undying'),
  mounts: set('saddle elytra'),
  soil: set('dirt coarse_dirt grass_block podzol mycelium rooted_dirt mud muddy_mangrove_roots clay sand red_sand gravel snow snow_block snowball ice packed_ice blue_ice powder_snow'),
  plants: set('short_grass tall_grass fern large_fern dead_bush bush firefly_bush vine glow_lichen lily_pad azalea flowering_azalea azalea_leaves flowering_azalea_leaves hanging_roots big_dripleaf small_dripleaf moss_block moss_carpet pale_moss_block pale_moss_carpet pale_hanging_moss leaf_litter short_dry_grass tall_dry_grass red_shrub spore_blossom'),
  flowers: set('pink_petals wildflowers open_eyeblossom closed_eyeblossom torchflower pitcher_plant cactus_flower golden_dandelion wither_rose sunflower lilac rose_bush peony'),
  fungi: set('brown_mushroom red_mushroom brown_mushroom_block red_mushroom_block mushroom_stem crimson_fungus warped_fungus crimson_roots warped_roots crimson_nylium warped_nylium nether_wart_block warped_wart_block shroomlight nether_sprouts weeping_vines twisting_vines shelf_mushroom'),
  ocean: set('kelp seagrass sea_pickle sponge wet_sponge turtle_egg dried_kelp_block prismarine_shard prismarine_crystals nautilus_shell heart_of_the_sea conduit'),
  caves: set('amethyst_block small_amethyst_bud medium_amethyst_bud large_amethyst_bud amethyst_cluster pointed_dripstone dripstone_block calcite sculk sculk_vein sculk_catalyst sculk_shrieker obsidian crying_obsidian cobweb magma_block ochre_froglight verdant_froglight pearlescent_froglight'),
  nether: set('netherrack soul_sand soul_soil glowstone bone_block chorus_flower end_stone'),
  materials: set('coal charcoal diamond emerald lapis_lazuli quartz amethyst_shard netherite_scrap flint resin_clump glowstone_dust'),
  mineralBlocks: set('coal_block iron_block gold_block diamond_block emerald_block lapis_block netherite_block raw_iron_block raw_gold_block raw_copper_block'),
  crops: set('wheat wheat_seeds beetroot_seeds torchflower_seeds pitcher_pod melon pumpkin carved_pumpkin sugar_cane cactus cocoa_beans nether_wart hay_block melon_seeds pumpkin_seeds'),
  animals: set('leather rabbit_hide feather egg blue_egg brown_egg honeycomb honey_block honeycomb_block ink_sac glow_ink_sac turtle_scute armadillo_scute bee_nest beehive sniffer_egg'),
  mobs: set('rotten_flesh bone string spider_eye gunpowder slime_ball slime_block ender_pearl ender_eye blaze_rod breeze_rod ghast_tear phantom_membrane shulker_shell dragon_breath nether_star rabbit_foot'),
  treasure: set('echo_shard disc_fragment_5 heavy_core trial_key ominous_trial_key dragon_egg experience_bottle enchanted_golden_apple'),
  redstone: set('redstone redstone_torch redstone_block repeater comparator piston sticky_piston observer dispenser dropper hopper lever tripwire_hook target daylight_detector note_block jukebox sculk_sensor calibrated_sculk_sensor redstone_lamp tnt crafter trapped_chest stone_button polished_blackstone_button stone_pressure_plate polished_blackstone_pressure_plate light_weighted_pressure_plate heavy_weighted_pressure_plate iron_door iron_trapdoor'),
  work: set('crafting_table furnace blast_furnace smoker anvil chipped_anvil damaged_anvil grindstone smithing_table cartography_table loom stonecutter fletching_table composter cauldron brewing_stand enchanting_table lectern bookshelf chiseled_bookshelf beacon respawn_anchor lodestone bell end_crystal'),
  storage: set('chest barrel ender_chest'),
  light: set('torch soul_torch copper_torch lantern soul_lantern campfire soul_campfire jack_o_lantern sea_lantern end_rod'),
  decor: set('painting flower_pot armor_stand iron_chain iron_bars ladder scaffolding decorated_pot item_frame glow_item_frame creaking_heart'),
  brewing: set('glass_bottle blaze_powder fermented_spider_eye glistering_melon_slice golden_carrot magma_cream sugar'),
};

// Ordered rules: the first match decides the sub-category.
const RULES = [
  // gear
  ['gear.tools', (id) => /_(pickaxe|axe|shovel|hoe)$/.test(id) || S.tools.has(id)],
  ['gear.weapons', (id) => /_(sword|spear)$/.test(id) || S.weapons.has(id)],
  ['gear.mounts', (id, c) => /_(horse_armor|nautilus_armor|harness)$/.test(id) || id === 'wolf_armor' || S.mounts.has(id)],
  ['gear.armor', (id) => /_(helmet|chestplate|leggings|boots)$/.test(id)],
  // collectibles
  ['drops.discs', (id) => /^music_disc_/.test(id)],
  ['drops.sherds', (id) => /_pottery_sherd$/.test(id)],
  ['drops.templates', (id) => /_smithing_template$|_banner_pattern$/.test(id)],
  ['drops.treasure', (id) => S.treasure.has(id) || /(_head|_skull)$/.test(id)],
  ['drops.mobs', (id) => S.mobs.has(id)],
  // redstone
  ['redstone.rails', (id) => /rail$|minecart$/.test(id)],
  ['redstone.parts', (id) => S.redstone.has(id)],
  // colored
  ['color.dyes', (id) => /_dye$|candle$/.test(id)],
  ['color.beds', (id) => /(_bed|_banner|_cushion)$/.test(id)],
  ['color.wool', (id) => /(_wool|_carpet|_wool_stairs|_wool_slab)$/.test(id) && colorRe.test(id)],
  ['color.concrete', (id) => /concrete/.test(id)],
  ['color.terracotta', (id) => /terracotta/.test(id)],
  ['color.glass', (id) => /glass/.test(id) && id !== 'glass_bottle' && id !== 'spyglass'],
  // functional
  ['home.storage', (id) => S.storage.has(id) || /shulker_box$|_shelf$/.test(id) || (/copper_chest$/.test(id))],
  ['home.work', (id) => S.work.has(id)],
  ['home.light', (id) => S.light.has(id) || /copper_lantern$/.test(id)],
  ['home.brewing', (id) => S.brewing.has(id)],
  // ores
  ['ores.ores', (id) => /_ore$/.test(id) || id === 'ancient_debris'],
  ['ores.blocks', (id) => S.mineralBlocks.has(id)],
  ['ores.materials', (id) => S.materials.has(id) || /^raw_(iron|gold|copper)$|_(ingot|nugget)$/.test(id)],
  // copper
  ['stone.waxed', (id) => /^waxed_/.test(id)],
  ['stone.copper', (id) => /copper/.test(id) || /lightning_rod$/.test(id)],
  // wood
  ['@wood', (id) => (woodRe.test(id) && !S.fungi.has(id)) || id === 'bamboo' || /^(red|orange|yellow)_poplar_leaves$/.test(id) || id === 'mangrove_propagule'],
  // stone families (specific before generic)
  ['stone.sulfur', (id) => /sulfur|cinnabar/.test(id)],
  ['stone.nether', (id) => /blackstone|basalt|nether_brick/.test(id)],
  ['stone.end', (id) => /end_stone|purpur/.test(id)],
  ['stone.quartz', (id) => /quartz|prismarine/.test(id) && !S.ocean.has(id)],
  ['stone.sandstone', (id) => /sandstone/.test(id)],
  ['stone.deepslate', (id) => /deepslate|tuff/.test(id)],
  ['stone.igneous', (id) => /granite|diorite|andesite/.test(id)],
  ['stone.bricks', (id) => /^(bricks?|brick_|mud_brick|packed_mud|resin_|chiseled_resin)/.test(id) || id === 'brick' || id === 'nether_brick' || id === 'resin_brick'],
  ['stone.stone', (id) => /(^|_)(stone|cobblestone)(_|$)/.test(id) && !/(grind|lode|drip|glow|red|sand)stone/.test(id)],
  // nature
  ['nature.soil', (id) => S.soil.has(id) || id === 'clay_ball'],
  ['nature.flowers', (id, c) => c.tag('flowers').has(id) || S.flowers.has(id)],
  ['nature.fungi', (id) => S.fungi.has(id)],
  ['nature.ocean', (id) => S.ocean.has(id) || /coral/.test(id)],
  ['nature.caves', (id) => S.caves.has(id)],
  ['nature.nether', (id) => S.nether.has(id)],
  ['nature.plants', (id) => S.plants.has(id)],
  // farming
  ['farm.buckets', (id) => /bucket$/.test(id)],
  ['farm.animals', (id) => S.animals.has(id)],
  ['farm.crops', (id) => S.crops.has(id)],
  ['farm.food', (id, c) => c.isFood(id) || id === 'cake'],
  ['home.decor', (id) => S.decor.has(id) || /_sign$/.test(id)],
];

export function classify(id, ctx) {
  for (const [sub, test] of RULES) {
    if (!test(id, ctx)) continue;
    if (sub === '@wood') {
      if (id === 'bamboo') return 'wood.bamboo';
      if (/poplar_leaves$/.test(id)) return 'wood.poplar';
      if (id === 'mangrove_propagule') return 'wood.mangrove';
      return `wood.${id.match(woodRe)[2]}`;
    }
    return sub;
  }
  return 'home.misc';
}

// ---------------------------------------------------------------------------
// Ordering inside a sub-category
// ---------------------------------------------------------------------------
const SHAPES = ['_hanging_sign', '_pressure_plate', '_fence_gate', '_chest_boat', '_chest_raft', '_trapdoor', '_stairs', '_button', '_fence', '_slab', '_wall', '_door', '_sign', '_shelf', '_boat', '_raft', '_leaves', '_sapling', '_propagule'];
const SHAPE_RANK = { '': 0, _stairs: 1, _slab: 2, _wall: 3, _fence: 4, _fence_gate: 5, _door: 6, _trapdoor: 7, _pressure_plate: 8, _button: 9, _sign: 10, _hanging_sign: 11, _shelf: 12, _boat: 13, _raft: 13, _chest_boat: 14, _chest_raft: 14, _leaves: 15, _sapling: 16, _propagule: 16 };
const MATERIALS = ['wooden', 'leather', 'stone', 'chainmail', 'copper', 'golden', 'iron', 'diamond', 'netherite', 'turtle'];
const WOOD_PARTS = ['_log', '_stem', '_wood', '_hyphae', '_block', '_planks', '_mosaic'];

export function sortKey(id, sub) {
  const pad = (n) => String(n).padStart(3, '0');
  if (sub.startsWith('gear.') && sub !== 'gear.books') {
    const m = MATERIALS.findIndex((x) => id.startsWith(`${x}_`));
    const type = m >= 0 ? id.slice(MATERIALS[m].length + 1) : id;
    return `${type}|${pad(m < 0 ? 99 : m)}|${id}`;
  }
  let shape = '';
  let stem = id;
  for (const s of SHAPES) if (id.endsWith(s)) { shape = s; stem = id.slice(0, -s.length); break; }
  if (sub.startsWith('color.')) {
    const cm = id.match(colorRe);
    const ci = cm ? COLORS.indexOf(cm[1]) : -1;
    const type = cm ? id.slice(cm[0].length) : id;
    return `${type}|${pad(ci + 1)}|${id}`;
  }
  if (sub.startsWith('wood.')) {
    const stripped = id.startsWith('stripped_') ? 1 : 0;
    const part = WOOD_PARTS.findIndex((p) => stem.endsWith(p));
    const rank = shape ? 20 + SHAPE_RANK[shape] : (part >= 0 ? part * 2 + stripped : 19);
    return `${pad(rank)}|${id}`;
  }
  return `${stem}|${pad(SHAPE_RANK[shape] ?? 0)}|${id}`;
}
