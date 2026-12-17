const CONSOLE_BLOCKS = new Set(`
activator_rail anvil barrier beacon bed bedrock beetroots birch_door birch_fence birch_fence_gate birch_stairs
blue_ice bone_block bookshelf brewing_stand brick_block brick_stairs brown_mushroom brown_mushroom_block
bubble_column_segment cactus cake carpet carrots carved_pumpkin cauldron chain_command_block chest chorus_flower
chorus_plant clay coal_block coal_ore cobblestone cobblestone_wall cocoa command_block concrete concrete_powder
conduit coral coral_block coral_fan crafting_table dark_oak_door dark_oak_fence dark_oak_fence_gate dark_oak_stairs
daylight_detector deadbush detector_rail diamond_block diamond_ore dirt dispenser double_plant dragon_egg
dried_kelp_block dropper emerald_block emerald_ore enchanting_table end_bricks end_gateway end_portal end_portal_frame
end_rod end_stone ender_chest farmland fence fence_gate fire flower_pot flowing_lava flowing_water frosted_ice furnace
glass glass_pane glowstone gold_block gold_ore golden_rail grass grass_path gravel hardened_clay hay_block
heavy_weighted_pressure_plate hopper ice iron_bars iron_block iron_door iron_ore iron_trapdoor jukebox kelp ladder
lapis_block lapis_ore lava leaves leaves2 lever light_weighted_pressure_plate lit_pumpkin log log2 magma melon_block
melon_stem mob_spawner mossy_cobblestone mycelium nether_brick nether_brick_fence nether_brick_stairs nether_wart
nether_wart_block netherrack noteblock observer obsidian packed_ice piston piston_head planks portal potatoes
powered_comparator powered_repeater prismarine prismarine_stairs pumpkin pumpkin_stem purpur_block purpur_pillar
purpur_slab purpur_stairs quartz_block quartz_ore quartz_stairs rail red_flower red_mushroom red_mushroom_block
red_nether_brick red_sandstone red_sandstone_stairs redstone_block redstone_lamp redstone_ore redstone_torch
redstone_wire reeds repeating_command_block sand sandstone sandstone_stairs sapling sea_grass sea_lantern sea_pickle
silver_shulker_box skull slime snow snow_layer soul_sand sponge spruce_door spruce_fence spruce_fence_gate
spruce_stairs stained_glass stained_glass_pane stained_hardened_clay standing_banner standing_sign sticky_piston
stone stone_brick_stairs stone_button stone_pressure_plate stone_slab stone_slab2 stone_stairs stonebrick
structure_block tallgrass tnt torch trapdoor trapped_chest tripwire tripwire_hook turtle_egg unpowered_comparator
unpowered_repeater vine wall_banner wall_sign water waterlily web wheat wooden_button wooden_door wooden_pressure_plate
wooden_slab wool yellow_flower white_shulker_box orange_shulker_box magenta_shulker_box light_blue_shulker_box
yellow_shulker_box lime_shulker_box pink_shulker_box gray_shulker_box cyan_shulker_box purple_shulker_box
blue_shulker_box brown_shulker_box green_shulker_box red_shulker_box black_shulker_box
`.trim().split(/\s+/));

const AIR = new Set(['air', 'cave_air', 'void_air', 'structure_void', 'barrier', 'light', 'moving_piston']);

const DYES = ['white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray', 'light_gray', 'cyan',
  'purple', 'blue', 'brown', 'green', 'red', 'black'];

const SWAPS = {
  deepslate: 'cobblestone',
  cobbled_deepslate: 'cobblestone',
  polished_deepslate: 'polished_andesite',
  deepslate_bricks: 'stone_bricks',
  cracked_deepslate_bricks: 'cracked_stone_bricks',
  deepslate_tiles: 'stone_bricks',
  cracked_deepslate_tiles: 'cracked_stone_bricks',
  chiseled_deepslate: 'chiseled_stone_bricks',
  reinforced_deepslate: 'obsidian',
  blackstone: 'nether_bricks',
  polished_blackstone: 'nether_bricks',
  polished_blackstone_bricks: 'nether_bricks',
  cracked_polished_blackstone_bricks: 'nether_bricks',
  chiseled_polished_blackstone: 'nether_bricks',
  gilded_blackstone: 'nether_bricks',
  tuff: 'andesite',
  polished_tuff: 'polished_andesite',
  tuff_bricks: 'stone_bricks',
  chiseled_tuff: 'chiseled_stone_bricks',
  chiseled_tuff_bricks: 'chiseled_stone_bricks',
  calcite: 'diorite',
  dripstone_block: 'granite',
  basalt: 'polished_andesite',
  polished_basalt: 'polished_andesite',
  smooth_basalt: 'gray_concrete',
  mud: 'dirt',
  packed_mud: 'terracotta',
  mud_bricks: 'bricks',
  muddy_mangrove_roots: 'dirt',
  resin_block: 'orange_terracotta',
  resin_bricks: 'bricks',
  chiseled_resin_bricks: 'bricks',
  amethyst_block: 'purpur_block',
  budding_amethyst: 'purpur_block',
  quartz_bricks: 'quartz_block',
  crying_obsidian: 'obsidian',
  respawn_anchor: 'obsidian',
  lodestone: 'chiseled_stone_bricks',
  crimson_nylium: 'netherrack',
  warped_nylium: 'netherrack',
  warped_wart_block: 'cyan_terracotta',
  soul_soil: 'soul_sand',
  ancient_debris: 'netherrack',
  nether_gold_ore: 'nether_quartz_ore',
  soul_torch: 'torch',
  soul_wall_torch: 'wall_torch',
  soul_campfire: 'campfire',
  soul_fire: 'fire',
  honey_block: 'orange_stained_glass',
  honeycomb_block: 'orange_terracotta',
  sculk: 'black_concrete',
  sculk_catalyst: 'black_concrete',
  moss_carpet: 'green_carpet',
  pale_moss_block: 'light_gray_wool',
  pale_moss_carpet: 'light_gray_carpet',
  creaking_heart: 'birch_log',
  azalea: 'oak_leaves',
  flowering_azalea: 'oak_leaves',
  target: 'white_concrete',
  lectern: 'bookshelf',
  chiseled_bookshelf: 'bookshelf',
  beehive: 'oak_planks',
  bee_nest: 'oak_planks',
  crafter: 'crafting_table',
  water_cauldron: 'cauldron',
  lava_cauldron: 'cauldron',
  powder_snow_cauldron: 'cauldron',
  powder_snow: 'snow_block',
  seagrass: 'sea_grass',
  tall_seagrass: 'sea_grass',
  kelp_plant: 'kelp',
  bubble_column: 'water',
  spawner: 'mob_spawner',
  powered_rail: 'golden_rail',
  repeater: 'unpowered_repeater',
  comparator: 'unpowered_comparator',
  mangrove_roots: 'mangrove_fence',
  decorated_pot: 'flower_pot',
  nether_portal: 'portal',
  cornflower: 'blue_orchid',
  lily_of_the_valley: 'white_tulip',
  wither_rose: 'poppy',
  torchflower: 'orange_tulip',
  pitcher_plant: 'peony',
  crimson_fungus: 'red_mushroom',
  warped_fungus: 'brown_mushroom',
  bamboo: 'sugar_cane',
  bamboo_block: 'bamboo_log',
  stripped_bamboo_block: 'stripped_bamboo_log',
  bamboo_mosaic: 'bamboo_planks',
  bamboo_mosaic_slab: 'bamboo_slab',
  bamboo_mosaic_stairs: 'bamboo_stairs',
  chain: 'iron_bars',
  iron_chain: 'iron_bars',
  raw_iron_block: 'iron_block',
  raw_gold_block: 'gold_block',
  raw_copper_block: 'orange_terracotta',
  shulker_box: 'purple_shulker_box',
  candle_cake: 'cake',
};

const FAMILIES = {
  cobbled_deepslate: 'cobblestone',
  polished_deepslate: 'polished_andesite',
  deepslate_brick: 'stone_brick',
  deepslate_tile: 'stone_brick',
  blackstone: 'nether_brick',
  polished_blackstone: 'nether_brick',
  polished_blackstone_brick: 'nether_brick',
  tuff: 'andesite',
  polished_tuff: 'polished_andesite',
  tuff_brick: 'stone_brick',
  mud_brick: 'brick',
  resin_brick: 'brick',
};

const SHAPES = ['stairs', 'slab', 'wall'];

const COPPER_STAGES = {
  '': { block: 'orange_terracotta', shape: 'red_sandstone' },
  exposed_: { block: 'terracotta', shape: 'brick' },
  weathered_: { block: 'cyan_terracotta', shape: 'prismarine' },
  oxidized_: { block: 'prismarine', shape: 'prismarine' },
};

const COPPER_PARTS = [
  ['_stairs', (stage) => `${stage.shape}_stairs`],
  ['_slab', (stage) => `${stage.shape}_slab`],
  ['_trapdoor', () => 'iron_trapdoor'],
  ['_door', () => 'iron_door'],
  ['_bulb', () => 'glowstone'],
  ['_lantern', () => 'lantern'],
  ['_wall_torch', () => 'wall_torch'],
  ['_torch', () => 'torch'],
  ['_bars', () => 'iron_bars'],
  ['_chain', () => 'iron_bars'],
  ['_chest', () => 'chest'],
  ['lightning_rod', () => 'end_rod'],
];

const SUFFIXES = [
  ['_wall_hanging_sign', null],
  ['_hanging_sign', null],
  ['_wall_sign', 'wall_sign'],
  ['_sign', 'standing_sign'],
  ['_wall_banner', 'wall_banner'],
  ['_banner', 'standing_banner'],
  ['_candle_cake', 'cake'],
  ['_candle', null],
  ['_shulker_box', 'purple_shulker_box'],
  ['_coral_block', 'coral_block'],
  ['_coral_wall_fan', 'coral_fan'],
  ['_coral_fan', 'coral_fan'],
  ['_coral', 'coral'],
  ['_wall_head', 'skull'],
  ['_wall_skull', 'skull'],
  ['_head', 'skull'],
  ['_skull', 'skull'],
  ['_froglight', 'glowstone'],
  ['_stairs', 'stone_stairs'],
  ['_slab', 'stone_slab'],
  ['_wall', 'cobblestone_wall'],
  ['_fence_gate', 'oak_fence_gate'],
  ['_fence', 'oak_fence'],
  ['_trapdoor', 'oak_trapdoor'],
  ['_door', 'oak_door'],
  ['_button', 'stone_button'],
  ['_pressure_plate', 'stone_pressure_plate'],
  ['_leaves', 'oak_leaves'],
  ['_log', 'oak_log'],
  ['_wood', 'oak_wood'],
  ['_planks', 'oak_planks'],
  ['_sapling', 'oak_sapling'],
  ['_carpet', 'white_carpet'],
  ['_bed', 'red_bed'],
  ['_bricks', 'stone_bricks'],
  ['_tiles', 'stone_bricks'],
  ['_ore', 'stone'],
  ['_glass_pane', 'glass_pane'],
  ['_glass', 'glass'],
];

export const Kind = {
  Exact: 'exact',
  Swap: 'swap',
  Default: 'default',
  Drop: 'drop',
  Air: 'air',
};

function parseMap(text) {
  const entries = new Map();
  for (const line of text.split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    const parts = line.trim().split(/\s+/);
    if (parts.length < 3 || entries.has(parts[0])) continue;
    const keys = new Set();
    for (const rule of parts.slice(3)) {
      if (rule === 'late') continue;
      const condition = rule.slice(0, rule.lastIndexOf(':'));
      for (const pair of condition.split('&')) keys.add(pair.split('=')[0]);
    }
    entries.set(parts[0], { console: parts[1], keys });
  }
  return entries;
}

export class BlockMap {
  constructor(text) {
    this.text = text;
    this.entries = parseMap(text);
  }

  known(name) {
    return this.entries.has(name) || CONSOLE_BLOCKS.has(name);
  }

  copper(name) {
    const match = /^(exposed_|weathered_|oxidized_)?(.+)$/.exec(name);
    const part = match[2];
    if (!part.includes('copper') && part !== 'lightning_rod') return null;
    if (part.endsWith('_ore')) return null;
    const stage = COPPER_STAGES[match[1] || ''];
    for (const [suffix, pick] of COPPER_PARTS) {
      if (part.endsWith(suffix)) return pick(stage);
    }
    return stage.block;
  }

  rewrites(name) {
    const out = [];
    const bare = name.replace(/^waxed_/, '');
    out.push(bare);
    out.push(this.copper(bare));
    out.push(bare.replace(/_stem$/, '_log').replace(/_hyphae$/, '_wood'));
    out.push(bare.replace(/(^|_)pale_oak(?=_|$)/, '$1birch'));
    if (bare.startsWith('potted_')) out.push('flower_pot');
    for (const [family, target] of Object.entries(FAMILIES)) {
      for (const shape of SHAPES) {
        if (bare === `${family}_${shape}`) out.push(`${target}_${shape}`);
      }
    }
    const dye = DYES.find((colour) => bare.startsWith(`${colour}_`));
    if (dye && bare.endsWith('_shulker_box')) out.push(`${dye === 'light_gray' ? 'silver' : dye}_shulker_box`);
    return out.filter((candidate) => candidate && candidate !== name);
  }

  resolveName(name) {
    if (AIR.has(name)) return { name: 'air', kind: Kind.Air };
    if (this.entries.has(name)) return { name, kind: Kind.Exact };
    const swap = SWAPS[name];
    if (swap && this.known(swap)) return { name: swap, kind: this.kindOf(swap) };
    if (CONSOLE_BLOCKS.has(name)) return { name, kind: Kind.Default };
    for (const candidate of this.rewrites(name)) {
      if (AIR.has(candidate)) return { name: 'air', kind: Kind.Air };
      if (SWAPS[candidate] && this.known(SWAPS[candidate])) {
        return { name: SWAPS[candidate], kind: this.kindOf(SWAPS[candidate]) };
      }
      if (this.known(candidate)) return { name: candidate, kind: this.kindOf(candidate) };
    }
    if (name.includes(':')) return { name, kind: Kind.Drop };
    for (const [suffix, target] of SUFFIXES) {
      if (!name.endsWith(suffix)) continue;
      if (!target) return { name, kind: Kind.Drop };
      if (this.known(target)) return { name: target, kind: this.kindOf(target) };
    }
    return { name, kind: Kind.Drop };
  }

  kindOf(name) {
    return this.entries.has(name) ? Kind.Swap : Kind.Default;
  }

  doubleSlab(name) {
    const base = name.slice(0, -'_slab'.length);
    return [base, `${base}s`, `${base}_block`, `${base}_planks`].find((candidate) => this.entries.has(candidate));
  }

  resolve(state) {
    const result = this.resolveName(state.name);
    if (result.kind === Kind.Air || result.kind === Kind.Drop) return { ...result, props: {} };
    let { name } = result;
    let kind = result.kind;
    if (name.endsWith('_slab') && state.props.type === 'double') {
      const full = this.doubleSlab(name);
      if (full) {
        name = full;
        if (kind === Kind.Exact) kind = Kind.Swap;
      }
    }
    const entry = this.entries.get(name);
    const props = {};
    if (entry) {
      for (const key of Object.keys(state.props).sort()) {
        if (entry.keys.has(key)) props[key] = state.props[key];
      }
    }
    return { name, kind, props };
  }
}

export async function loadBlockMap(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url} (${response.status}).`);
  return new BlockMap(await response.text());
}
