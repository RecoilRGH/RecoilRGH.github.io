import { ROWS } from './texrows.js';

// The console's block atlas: 16 squares across and 34 down, each drawn at 32 x 32.
export const TILE = 32;
export const COLS = 16;
export const ROW_COUNT = 34;
export const TILE_BYTES = TILE * TILE * 4;
export const RAW_SIZE = COLS * ROW_COUNT * TILE_BYTES;

const COLORS = ['white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray',
  'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black'];
const WOODS = [['oak', 'oak'], ['spruce', 'spruce'], ['birch', 'birch'], ['jungle', 'jungle'],
  ['acacia', 'acacia'], ['dark_oak', 'big_oak']];

// Packs made before Minecraft 1.13 call their block pictures by other names. new name -> old names.
const LEGACY = new Map();
const add = (name, ...old) => LEGACY.set(name, old);

for (const color of COLORS) {
  const old = color === 'light_gray' ? 'silver' : color;
  add(`${color}_wool`, `wool_colored_${old}`);
  add(`${color}_terracotta`, `hardened_clay_stained_${old}`);
  add(`${color}_stained_glass`, `glass_${old}`);
  add(`${color}_stained_glass_pane_top`, `glass_pane_top_${old}`);
  add(`${color}_concrete`, `concrete_${old}`);
  add(`${color}_concrete_powder`, `concrete_powder_${old}`);
  add(`${color}_glazed_terracotta`, `glazed_terracotta_${old}`);
}
for (const [wood, old] of WOODS) {
  add(`${wood}_planks`, `planks_${old}`);
  add(`${wood}_log`, `log_${old}`);
  add(`${wood}_log_top`, `log_${old}_top`);
  add(`${wood}_leaves`, `leaves_${old}`);
  add(`${wood}_sapling`, `sapling_${wood === 'dark_oak' ? 'roofed_oak' : old}`);
  add(`${wood}_door_top`, wood === 'oak' ? 'door_wood_upper' : `door_${old}_upper`);
  add(`${wood}_door_bottom`, wood === 'oak' ? 'door_wood_lower' : `door_${old}_lower`);
}

const SINGLES = `
grass_block_top:grass_top grass_block_side:grass_side grass_block_side_overlay:grass_side_overlay
grass_block_snow:grass_side_snowed stone_bricks:stonebrick mossy_stone_bricks:stonebrick_mossy
cracked_stone_bricks:stonebrick_cracked chiseled_stone_bricks:stonebrick_carved
mossy_cobblestone:cobblestone_mossy bricks:brick nether_bricks:nether_brick
red_nether_bricks:red_nether_brick terracotta:hardened_clay sandstone:sandstone_normal
chiseled_sandstone:sandstone_carved cut_sandstone:sandstone_smooth red_sandstone:red_sandstone_normal
chiseled_red_sandstone:red_sandstone_carved cut_red_sandstone:red_sandstone_smooth
wet_sponge:sponge_wet furnace_front:furnace_front_off farmland:farmland_dry farmland_moist:farmland_wet
sugar_cane:reeds lily_pad:waterlily short_grass:tallgrass dead_bush:deadbush poppy:flower_rose
dandelion:flower_dandelion allium:flower_allium blue_orchid:flower_blue_orchid
azure_bluet:flower_houstonia oxeye_daisy:flower_oxeye_daisy red_tulip:flower_tulip_red
orange_tulip:flower_tulip_orange white_tulip:flower_tulip_white pink_tulip:flower_tulip_pink
torch:torch_on redstone_torch:redstone_torch_on rail:rail_normal rail_corner:rail_normal_turned
powered_rail:rail_golden powered_rail_on:rail_golden_powered detector_rail:rail_detector
detector_rail_on:rail_detector_powered activator_rail:rail_activator
activator_rail_on:rail_activator_powered slime_block:slime jack_o_lantern:pumpkin_face_on
carved_pumpkin:pumpkin_face_off redstone_lamp:redstone_lamp_off podzol_top:dirt_podzol_top
podzol_side:dirt_podzol_side oak_trapdoor:trapdoor mushroom_stem:mushroom_block_skin_stem
red_mushroom_block:mushroom_block_skin_red brown_mushroom_block:mushroom_block_skin_brown
nether_quartz_ore:quartz_ore chiseled_quartz_block:quartz_block_chiseled
chiseled_quartz_block_top:quartz_block_chiseled_top quartz_pillar_side:quartz_block_lines
quartz_pillar_top:quartz_block_lines_top smooth_stone:stone_slab_top
smooth_stone_slab_side:stone_slab_side anvil:anvil_base anvil_top:anvil_top_damaged_0
chipped_anvil_top:anvil_top_damaged_1 damaged_anvil_top:anvil_top_damaged_2
melon_stem:melon_stem_disconnected attached_melon_stem:melon_stem_connected
pumpkin_stem:pumpkin_stem_disconnected attached_pumpkin_stem:pumpkin_stem_connected
end_stone_bricks:end_bricks dirt_path_side:grass_path_side dirt_path_top:grass_path_top
dark_prismarine:prismarine_dark prismarine:prismarine_rough purpur_pillar_side:purpur_pillar
spawner:mob_spawner cobweb:web iron_door_top:door_iron_upper iron_door_bottom:door_iron_lower
`.trim().split(/\s+/);
for (const pair of SINGLES) {
  const [name, old] = pair.split(':');
  add(name, old);
}

// Every picture name worth trying for a table entry, best first.
export function candidates(name) {
  const base = name.replace(/~$/, '');
  const names = [base, ...(LEGACY.get(base) || [])];
  const crop = /^(wheat|carrots|potatoes|nether_wart|beetroots)_stage(\d)$/.exec(base);
  if (crop) names.push(`${crop[1]}_stage_${crop[2]}`);
  return names;
}

// Finds the block pictures inside a pack, given every path in it. Returns picture name -> path.
const BLOCK_PATH = /(?:^|\/)textures\/blocks?\/([^/]+)\.png$/i;
export function indexBlockPictures(paths) {
  const out = new Map();
  for (const path of paths) {
    const match = BLOCK_PATH.exec(path.replace(/\\/g, '/'));
    if (match) out.set(match[1].toLowerCase(), path);
  }
  return out;
}

// Gives see-through pixels the colour of their neighbours so shrunk copies get no dark edges.
function bleed(colour, alpha) {
  const count = TILE * TILE;
  let known = new Uint8Array(count);
  let remaining = 0;
  for (let i = 0; i < count; i++) {
    known[i] = alpha[i] > 0 ? 1 : 0;
    remaining += known[i] ? 0 : 1;
  }
  if (remaining === 0 || remaining === count) return;
  const wrap = (v) => (v + TILE) % TILE;
  while (remaining > 0) {
    const next = known.slice();
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const i = y * TILE + x;
        if (known[i]) continue;
        let n = 0, r = 0, g = 0, b = 0;
        for (const j of [wrap(y - 1) * TILE + x, wrap(y + 1) * TILE + x, y * TILE + wrap(x - 1), y * TILE + wrap(x + 1)]) {
          if (!known[j]) continue;
          n++; r += colour[j * 3]; g += colour[j * 3 + 1]; b += colour[j * 3 + 2];
        }
        if (n) {
          colour[i * 3] = r / n; colour[i * 3 + 1] = g / n; colour[i * 3 + 2] = b / n;
          next[i] = 1;
          remaining--;
        }
      }
    }
    known = next;
  }
}

// One picture (RGBA, w x h, taller strips are animation frames) -> one 32 x 32 square, A R G B.
export function tileFromRGBA(rgba, w, h, solid) {
  const height = Math.min(w, h);
  const colour = new Float32Array(TILE * TILE * 3);
  const alpha = new Uint8Array(TILE * TILE);
  for (let y = 0; y < TILE; y++) {
    const sy = Math.floor(((y + 0.5) * height) / TILE);
    for (let x = 0; x < TILE; x++) {
      const sx = Math.floor(((x + 0.5) * w) / TILE);
      const from = (sy * w + sx) * 4;
      const i = y * TILE + x;
      let a = rgba[from + 3];
      for (let c = 0; c < 3; c++) {
        let v = rgba[from + c];
        if (solid) v = Math.round((v * a + 40 * (255 - a)) / 255);
        colour[i * 3 + c] = v;
      }
      alpha[i] = solid ? 255 : a;
    }
  }
  bleed(colour, alpha);
  const out = new Uint8Array(TILE_BYTES);
  for (let i = 0; i < TILE * TILE; i++) {
    out[i * 4] = alpha[i];
    out[i * 4 + 1] = Math.round(colour[i * 3]);
    out[i * 4 + 2] = Math.round(colour[i * 3 + 1]);
    out[i * 4 + 3] = Math.round(colour[i * 3 + 2]);
  }
  return out;
}

// find(name) -> { rgba, w, h } or null. A square the pack does not cover stays all zero: the plugin
// then keeps the player's own copy of the game's picture, so none of the game's art is in the file.
export function buildRaw(find) {
  const raw = new Uint8Array(RAW_SIZE);
  const missing = [];
  let replaced = 0;
  let named = 0;
  ROWS.forEach((names, row) => {
    names.forEach((name, column) => {
      if (!name) return;
      named++;
      const solid = name.endsWith('~');
      let picture = null;
      for (const option of candidates(name)) {
        picture = find(option);
        if (picture) break;
      }
      if (!picture) {
        missing.push(name.replace(/~$/, ''));
        return;
      }
      raw.set(tileFromRGBA(picture.rgba, picture.w, picture.h, solid), (row * COLS + column) * TILE_BYTES);
      replaced++;
    });
  });
  return { raw, replaced, named, missing: [...new Set(missing)] };
}
