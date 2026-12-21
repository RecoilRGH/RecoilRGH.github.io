import { TEXTURES, MAP, ITEMS, PAINTINGS, MOONS } from './pakdata.js?v=1.4';

const ITEM_SHEET = 0xffff;

const ALIASES = {
  'item/cart': ['entity/minecart'], 'item/sign': ['entity/sign'],
  'item/book': ['entity/enchanting_table_book'], 'item/xporb': ['entity/experience_orb'],
  'item/lead_knot': ['entity/lead_knot'], 'item/armorstand/wood': ['entity/armorstand/wood'],
  'item/banner/banner_base': ['entity/banner_base'], 'item/elytra': ['entity/elytra'],
  'item/boat/boat_oak': ['entity/boat/boat_oak'], 'item/boat/boat_spruce': ['entity/boat/boat_spruce'],
  'item/boat/boat_birch': ['entity/boat/boat_birch'], 'item/boat/boat_jungle': ['entity/boat/boat_jungle'],
  'item/boat/boat_acacia': ['entity/boat/boat_acacia'], 'item/boat/boat_darkoak': ['entity/boat/boat_darkoak'],
  'mob/saddle': ['entity/pig/pig_saddle'], 'mob/sheep_fur': ['entity/sheep/sheep_fur'],
  'mob/chicken': ['entity/chicken', 'entity/chicken/chicken', 'entity/chicken/temperate_chicken'],
  'mob/cow': ['entity/cow/cow', 'entity/cow/temperate_cow'],
  'mob/redcow': ['entity/cow/mooshroom', 'entity/cow/red_mooshroom'],
  'mob/pig': ['entity/pig/pig', 'entity/pig/temperate_pig'], 'mob/squid': ['entity/squid'],
  'mob/pigzombie': ['entity/zombie_pigman'], 'mob/fire': ['entity/blaze'],
  'mob/enderman': ['entity/enderman'], 'mob/silverfish': ['entity/silverfish'],
  'mob/endermite': ['entity/endermite'], 'mob/snowman': ['entity/snowman'],
  'mob/enderdragon/crystal': ['entity/endercrystal/endercrystal'],
  'mob/enderdragon/beam': ['entity/endercrystal/endercrystal_beam'],
  'mob/villager_golem': ['entity/iron_golem'], 'mob/cat_black': ['entity/cat/black'],
  'mob/cat_red': ['entity/cat/red'], 'mob/cat_siamese': ['entity/cat/siamese'],
  'mob/bat': ['entity/bat'], 'mob/witch': ['entity/witch'], 'mob/sea_turtle': ['entity/turtle/big_sea_turtle'],
  'mob/dolphin': ['entity/dolphin'], 'mob/phantom': ['entity/phantom'],
  'terrain/sun': ['environment/sun'], 'misc/beacon_beam': ['entity/beacon_beam'],
  '%blur%misc/glint': ['misc/enchanted_glint_item'], 'misc/particlefield': ['entity/end_portal'],
  'mob/steve': ['entity/steve'], 'mob/alex': ['entity/alex'],
  'mob/zombie_villager/zombie_farmer': ['entity/zombie_villager/zombie_farmer'],
};
for (let i = 0; i < 10; i++) ALIASES[`textures/destroy_stage_${i}`] = [`blocks/destroy_stage_${i}`];

const OLD_PACKS_ONLY = new Set(['mob/bat', 'mob/lava', 'mob/dolphin', 'mob/illager/vex', 'mob/illager/vex_charging',
  'mob/enderdragon/beam', ...['brown', 'white', 'black', 'gold', 'salt', 'white_splotched', 'toast', 'caerbannog']
    .map((k) => `mob/rabbit/${k}`)]);

const VILLAGERS = { villager: null, farmer: 'farmer', librarian: 'librarian', priest: 'cleric',
  smith: 'toolsmith', butcher: 'butcher' };
const ZOMBIE_VILLAGERS = { zombie_villager: null, zombie_farmer: 'farmer', zombie_librarian: 'librarian',
  zombie_priest: 'cleric', zombie_smith: 'toolsmith', zombie_butcher: 'butcher' };
const HORSES = new Set(['black', 'brown', 'chestnut', 'creamy', 'darkbrown', 'gray', 'white', 'zombie']);

const OLD_ITEMS = {
  wheat_seeds: 'seeds_wheat', golden_apple: 'apple_golden', snowball: 'snowball', elytra_broken: 'broken_elytra',
  sugar_cane: 'reeds', slime_ball: 'slimeball', bow: 'bow_standby', oak_sign: 'sign', oak_door: 'door_wood',
  iron_door: 'door_iron', fire_charge: 'fireball', chorus_fruit: 'chorus_fruit', clay_ball: 'clay_ball',
  book: 'book_normal', map: 'map_empty', pumpkin_seeds: 'seeds_pumpkin', melon_seeds: 'seeds_melon',
  popped_chorus_fruit: 'chorus_fruit_popped', fishing_rod_cast: 'fishing_rod_cast', water_bucket: 'bucket_water',
  lava_bucket: 'bucket_lava', milk_bucket: 'bucket_milk', bucket: 'bucket_empty', ink_sac: 'dye_powder_black',
  gray_dye: 'dye_powder_gray', fishing_rod: 'fishing_rod_uncast', porkchop: 'porkchop_raw',
  cooked_porkchop: 'porkchop_cooked', cod: 'fish_cod_raw', cooked_cod: 'fish_cod_cooked', red_dye: 'dye_powder_red',
  pink_dye: 'dye_powder_pink', bow_pulling_0: 'bow_pulling_0', beef: 'beef_raw', cooked_beef: 'beef_cooked',
  melon_slice: 'melon', green_dye: 'dye_powder_green', lime_dye: 'dye_powder_lime', baked_potato: 'potato_baked',
  chicken: 'chicken_raw', cooked_chicken: 'chicken_cooked', cocoa_beans: 'dye_powder_brown',
  yellow_dye: 'dye_powder_yellow', poisonous_potato: 'potato_poisonous', minecart: 'minecart_normal',
  oak_boat: 'oak_boat', glistering_melon_slice: 'melon_speckled', fermented_spider_eye: 'spider_eye_fermented',
  glass_bottle: 'potion_bottle_empty', potion_overlay: 'potion_overlay', lapis_lazuli: 'dye_powder_blue',
  light_blue_dye: 'dye_powder_light_blue', golden_carrot: 'carrot_golden', chest_minecart: 'minecart_chest',
  splash_potion: 'potion_bottle_splash', purple_dye: 'dye_powder_purple', magenta_dye: 'dye_powder_magenta',
  furnace_minecart: 'minecart_furnace', tropical_fish: 'fish_clownfish_raw', nether_brick: 'netherbrick',
  cyan_dye: 'dye_powder_cyan', orange_dye: 'dye_powder_orange', lingering_potion: 'potion_bottle_lingering',
  mutton: 'mutton_raw', rabbit: 'rabbit_raw', pufferfish: 'fish_pufferfish_raw', hopper_minecart: 'minecart_hopper',
  writable_book: 'book_writable', written_book: 'book_written', light_gray_dye: 'dye_powder_silver',
  bone_meal: 'dye_powder_white', beetroot_seeds: 'seeds_beetroot', cooked_mutton: 'mutton_cooked',
  cooked_rabbit: 'rabbit_cooked', salmon: 'fish_salmon_raw', cooked_salmon: 'fish_salmon_cooked',
  tnt_minecart: 'minecart_tnt', armor_stand: 'wooden_armorstand', firework_rocket: 'fireworks',
  firework_star: 'fireworks_charge', firework_star_overlay: 'fireworks_charge_overlay',
  enchanted_book: 'book_enchanted', acacia_door: 'door_acacia', birch_door: 'door_birch',
  dark_oak_door: 'door_dark_oak', jungle_door: 'door_jungle', spruce_door: 'door_spruce',
  command_block_minecart: 'minecart_command_block', totem_of_undying: 'totem',
};
const OLD_WORDS = [[/^wooden_(sword|shovel|pickaxe|axe|hoe)$/, 'wood_$1'],
  [/^golden_(sword|shovel|pickaxe|axe|hoe|helmet|chestplate|leggings|boots)$/, 'gold_$1'],
  [/^golden_horse_armor$/, 'gold_horse_armor'], [/^music_disc_(.+)$/, 'record_$1']];

export function itemNames(name) {
  const names = [`item/${name}`, `items/${name}`];
  if (OLD_ITEMS[name]) names.push(`items/${OLD_ITEMS[name]}`);
  for (const [pattern, to] of OLD_WORDS) if (pattern.test(name)) names.push(`items/${name.replace(pattern, to)}`);
  return names;
}

export const picture = (w, h) => ({ rgba: new Uint8ClampedArray(w * h * 4), w, h });

export function crop(image, x, y, w, h) {
  const out = picture(w, h);
  for (let row = 0; row < h; row++) {
    if (y + row >= image.h) break;
    const from = ((y + row) * image.w + x) * 4;
    out.rgba.set(image.rgba.subarray(from, from + Math.max(0, Math.min(w, image.w - x)) * 4), row * w * 4);
  }
  return out;
}

export function resize(image, w, h) {
  if (image.w === w && image.h === h) return { rgba: new Uint8ClampedArray(image.rgba), w, h };
  const out = picture(w, h);
  for (let y = 0; y < h; y++) {
    const sy = Math.floor(((y + 0.5) * image.h) / h);
    for (let x = 0; x < w; x++) {
      const from = (sy * image.w + Math.floor(((x + 0.5) * image.w) / w)) * 4;
      out.rgba.set(image.rgba.subarray(from, from + 4), (y * w + x) * 4);
    }
  }
  return out;
}

export function paste(canvas, image, x, y) {
  for (let row = 0; row < image.h && y + row < canvas.h; row++) {
    const width = Math.min(image.w, canvas.w - x);
    canvas.rgba.set(image.rgba.subarray(row * image.w * 4, (row * image.w + width) * 4), ((y + row) * canvas.w + x) * 4);
  }
}

function over(canvas, image, x = 0, y = 0) {
  for (let row = 0; row < image.h; row++) {
    for (let column = 0; column < image.w; column++) {
      const from = (row * image.w + column) * 4;
      const to = ((y + row) * canvas.w + x + column) * 4;
      const a = image.rgba[from + 3] / 255;
      if (!a) continue;
      const under = (canvas.rgba[to + 3] / 255) * (1 - a);
      const total = a + under;
      for (let c = 0; c < 3; c++) canvas.rgba[to + c] = (image.rgba[from + c] * a + canvas.rgba[to + c] * under) / total;
      canvas.rgba[to + 3] = total * 255;
    }
  }
}

function transpose(image, rotate) {
  const out = picture(image.w, image.h);
  for (let y = 0; y < image.h; y++) {
    for (let x = 0; x < image.w; x++) {
      const sx = rotate ? image.w - 1 - x : x;
      const from = ((image.h - 1 - y) * image.w + sx) * 4;
      out.rgba.set(image.rgba.subarray(from, from + 4), (y * image.w + x) * 4);
    }
  }
  return out;
}

function bleed(image) {
  const { rgba, w, h } = image;
  const known = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) known[i] = rgba[i * 4 + 3] > 0 ? 1 : 0;
  const around = (i) => {
    const x = i % w, y = (i - x) / w;
    return [((y + h - 1) % h) * w + x, ((y + 1) % h) * w + x, y * w + ((x + w - 1) % w), y * w + ((x + 1) % w)];
  };
  const colour = new Float32Array(w * h * 3);
  for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) colour[i * 3 + c] = rgba[i * 4 + c];
  let ring = [];
  const queued = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (!known[i] && around(i).some((j) => known[j])) { ring.push(i); queued[i] = 1; }
  }
  while (ring.length) {
    for (const i of ring) {
      let n = 0;
      const sum = [0, 0, 0];
      for (const j of around(i)) {
        if (!known[j]) continue;
        n++;
        for (let c = 0; c < 3; c++) sum[c] += colour[j * 3 + c];
      }
      for (let c = 0; c < 3; c++) colour[i * 3 + c] = sum[c] / n;
    }
    for (const i of ring) known[i] = 1;
    const next = [];
    for (const i of ring) {
      for (const j of around(i)) {
        if (!known[j] && !queued[j]) { next.push(j); queued[j] = 1; }
      }
    }
    ring = next;
  }
  for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) rgba[i * 4 + c] = colour[i * 3 + c];
  return image;
}

function half(image) {
  const out = picture(image.w >> 1, image.h >> 1);
  for (let y = 0; y < out.h; y++) {
    for (let x = 0; x < out.w; x++) {
      const at = (y * 2 * image.w + x * 2) * 4;
      for (let c = 0; c < 4; c++) {
        const sum = image.rgba[at + c] + image.rgba[at + 4 + c] + image.rgba[at + image.w * 4 + c]
          + image.rgba[at + image.w * 4 + 4 + c];
        out.rgba[(y * out.w + x) * 4 + c] = (sum + 2) >> 2;
      }
    }
  }
  return out;
}

function sheetFit(image, w, h) {
  if (!image || image.w * h > image.h * w) return null;
  if (image.w * h < image.h * w) image = crop(image, 0, 0, image.w, Math.floor((image.w * h) / w));
  return resize(image, w * 2, h * 2);
}

function layered(find, base, ...paths) {
  const image = find(base);
  if (!image) return null;
  const out = { rgba: new Uint8ClampedArray(image.rgba), w: image.w, h: image.h };
  for (const path of paths) {
    const top = find(path);
    if (top) over(out, resize(top, out.w, out.h));
  }
  return out;
}

const boxFaces = (u, v, w, h, d) => ({
  top: [u + d, v, w, d], bottom: [u + d + w, v, w, d], right: [u, v + d, d, h],
  front: [u + d, v + d, w, h], left: [u + d + w, v + d, d, h], back: [u + 2 * d + w, v + d, w, h],
});

function oldChestFaces(image, w, d, u, v, h) {
  const faces = boxFaces(u, v, w, h, d);
  const scale = Math.max(1, Math.floor(image.w / 64));
  const out = {};
  for (const [name, source, rotate] of [['top', 'bottom', false], ['bottom', 'top', false], ['front', 'back', true],
    ['back', 'front', true], ['right', 'right', true], ['left', 'left', true]]) {
    out[name] = transpose(crop(image, ...faces[source].map((n) => n * scale)), rotate);
  }
  return out;
}

const put = (canvas, [x, y, w, h], face) => paste(canvas, resize(face, w * 2, h * 2), x * 2, y * 2);

function chest(image) {
  const canvas = picture(128, 128);
  for (const [u, v, w, h, d] of [[0, 0, 14, 5, 14], [0, 19, 14, 10, 14], [0, 0, 2, 4, 1]]) {
    for (const [name, face] of Object.entries(oldChestFaces(image, w, d, u, v, h))) {
      put(canvas, boxFaces(u, v, w, h, d)[name], face);
    }
  }
  return canvas;
}

function doubleChest(left, right) {
  const canvas = picture(256, 128);
  for (const [v, h, wide, narrow, d, u] of [[0, 5, 30, 15, 14, 0], [19, 10, 30, 15, 14, 0], [0, 4, 2, 1, 1, 0]]) {
    const old = boxFaces(u, v, wide, h, d);
    const [a, b] = [left, right].map((image) => oldChestFaces(image, narrow, d, u, v, h));
    for (const name of ['top', 'bottom', 'front', 'back']) {
      const [x, y, w, fh] = old[name];
      const [first, second] = name === 'back' ? [a, b] : [b, a];
      put(canvas, [x, y, w / 2, fh], first[name]);
      put(canvas, [x + w / 2, y, w / 2, fh], second[name]);
    }
    put(canvas, old.right, b.right);
    put(canvas, old.left, a.left);
  }
  return canvas;
}

function move(canvas, source, scale, [x, y, w, h], [tx, ty], blend = false) {
  const part = resize(crop(source, x * scale, y * scale, w * scale, h * scale), w * 2, h * 2);
  (blend ? over : paste)(canvas, part, tx * 2, ty * 2);
}

function remodel(find, name) {
  const short = name.split('/').pop();
  if (name === 'mob/pigzombie') {
    const image = find('entity/piglin/zombified_piglin');
    if (!image) return null;
    const scale = Math.max(1, Math.floor(image.w / 64));
    const canvas = picture(128, 64);
    move(canvas, image, scale, [0, 16, 56, 16], [0, 16]);
    for (const [x, y, tx, ty] of [[9, 0, 8, 0], [19, 0, 16, 0], [0, 8, 0, 8], [9, 8, 8, 8], [18, 8, 16, 8], [27, 8, 24, 8]]) {
      move(canvas, image, scale, [x, y, 8, 8], [tx, ty]);
    }
    move(canvas, image, scale, [32, 2, 4, 4], [10, 12], true);
    return canvas;
  }
  if (name === 'mob/shulker/endergolem') {
    const image = find('entity/shulker/shulker_white') || find('entity/shulker/shulker');
    if (!image) return null;
    const scale = Math.max(1, Math.floor(image.w / 64));
    const canvas = picture(128, 256);
    move(canvas, image, scale, [0, 0, 64, 52], [0, 0]);
    move(canvas, image, scale, [0, 52, 24, 12], [0, 116]);
    return canvas;
  }
  const arrows = { 'item/arrows': [['arrow', 0], ['arrow_tipped', 10]], 'item/tipped_arrow': [['arrow_tipped', 0]],
    'item/spectral_arrow': [['arrow_spectral', 0]] }[name];
  if (arrows) {
    const canvas = picture(64, 64);
    let any = false;
    for (const [file, y] of arrows) {
      const image = find(`entity/projectiles/${file}`);
      if (!image) continue;
      const scale = Math.max(1, Math.floor(image.w / 32));
      move(canvas, image, scale, [0, 0, 16, 5], [0, y]);
      move(canvas, image, scale, [0, 5, 5, 5], [0, y + 5]);
      any = true;
    }
    return any ? canvas : null;
  }
  if (name === 'mob/zombie/drowned') {
    const image = find('entity/zombie/drowned');
    const outer = find('entity/zombie/drowned_outer_layer');
    if (!image || !outer) return null;
    const canvas = resize(image, 128, 128);
    const scale = Math.max(1, Math.floor(outer.w / 64));
    for (const [x, y, w, h, tx, ty] of [[0, 0, 32, 16, 32, 0], [0, 16, 16, 16, 0, 32], [16, 16, 24, 16, 16, 32],
      [40, 16, 16, 16, 40, 32], [16, 48, 16, 16, 0, 48], [32, 48, 16, 16, 48, 48]]) {
      move(canvas, outer, scale, [x, y, w, h], [tx, ty]);
    }
    return canvas;
  }
  if (name.startsWith('mob/zombie_villager/') && find('entity/zombie_villager/type/plains')) {
    const extra = ZOMBIE_VILLAGERS[short];
    const image = layered(find, 'entity/zombie_villager/zombie_villager', 'entity/zombie_villager/type/plains',
      ...(extra ? [`entity/zombie_villager/profession/${extra}`] : []));
    if (!image) return null;
    const out = resize(image, 128, 128);
    const arms = crop(out, 88, 44, 32, 32);
    for (const [x, y, w, h] of [[32, 0, 32, 18], [30, 46, 20, 18], [44, 22, 20, 16], [44, 38, 20, 16]]) {
      paste(out, picture(Math.min(w * 2, 128 - x * 2), Math.min(h * 2, 128 - y * 2)), x * 2, y * 2);
    }
    paste(out, arms, 88, 76);
    return out;
  }
  return null;
}

function paintings(find) {
  const whole = sheetFit(find('painting/paintings_kristoffer_zetterstrand'), 256, 256);
  if (whole) return whole;
  const back = find('painting/back');
  const all = PAINTINGS.map(([w, h, title, x, y]) => [find(`painting/${title}`), w, h, x, y]);
  if (!back || all.some(([image]) => !image)) return null;
  const canvas = picture(512, 512);
  const small = resize(back, 32, 32);
  for (let x = 384; x < 512; x += 32) for (let y = 0; y < 128; y += 32) paste(canvas, small, x, y);
  for (const [image, w, h, x, y] of all) paste(canvas, resize(image, w * 2, h * 2), x * 2, y * 2);
  return canvas;
}

function tiled(frames) {
  if (frames.some((f) => !f)) return null;
  const canvas = picture(256, Math.ceil(frames.length / 4) * 64);
  frames.forEach((frame, i) => paste(canvas, resize(frame, 64, 64), (i % 4) * 64, Math.floor(i / 4) * 64));
  return canvas;
}

function first(find, paths) {
  for (const path of paths) {
    const image = find(path);
    if (image) return image;
  }
  return null;
}

function entity(find, name, w, h, oldPack) {
  const short = name.split('/').pop();
  const rebuilt = remodel(find, name);
  if (rebuilt) return rebuilt;
  if (name === 'item/chest' || name === 'item/trapped' || name === 'item/enderchest') {
    const image = find(MAP[name]);
    if (find('entity/chest/normal_left')) return image ? chest(image) : null;
    return sheetFit(image, w, h);
  }
  if (name === 'item/largechest' || name === 'item/trapped_double') {
    const [left, right] = MAP[name].map((path) => find(path));
    if (left && right) return doubleChest(left, right);
    return sheetFit(find(name === 'item/largechest' ? 'entity/chest/normal_double' : 'entity/chest/trapped_double'), w, h);
  }
  if (name.startsWith('mob/villager/')) {
    const extra = VILLAGERS[short];
    if (find('entity/villager/type/plains')) {
      return sheetFit(layered(find, 'entity/villager/villager', 'entity/villager/type/plains',
        ...(extra ? [`entity/villager/profession/${extra}`] : [])), w, h);
    }
    return sheetFit(find(`entity/villager/${short}`), w, h);
  }
  if (name.startsWith('mob/horse/horse_') && HORSES.has(short.slice(6))) {
    return sheetFit(layered(find, MAP[name], 'entity/equipment/horse_saddle/saddle'), w, h);
  }
  if (name === 'mob/horse/donkey' || name === 'mob/horse/mule' || name === 'mob/horse/horse_skeleton') {
    const saddle = short === 'horse_skeleton' ? 'skeleton_horse' : short;
    return sheetFit(layered(find, `entity/horse/${short}`, `entity/equipment/${saddle}_saddle/saddle`), w, h);
  }
  if (name === 'art/kz') return paintings(find);
  if (name === 'terrain/moon_phases') {
    return sheetFit(find('environment/moon_phases'), w, h)
      || tiled(MOONS.map((m) => find(`environment/celestial/moon/${m}`)));
  }
  if (name === 'terrain/moon') {
    const full = find('environment/celestial/moon/full_moon');
    if (full) return resize(full, 64, 64);
    const sheet = find('environment/moon_phases');
    return sheet ? resize(crop(sheet, 0, 0, sheet.w >> 2, sheet.h >> 1), 64, 64) : null;
  }
  if (name === 'misc/explosion') {
    return sheetFit(find('entity/explosion'), w, h)
      || tiled(Array.from({ length: 16 }, (_, i) => find(`particle/explosion_${i}`)));
  }
  if (name === 'particles') return sheetFit(find('particle/particles'), w, h);
  if (!MAP[name] || (!oldPack && OLD_PACKS_ONLY.has(name))) return null;
  return sheetFit(first(find, [MAP[name], ...(ALIASES[name] || [])]), w, h);
}

function itemSheet(find) {
  const canvas = picture(512, 544);
  let used = 0;
  ITEMS.forEach((names, y) => {
    names.forEach((name, x) => {
      if (!name) return;
      let image = first(find, itemNames(name));
      if (!image) return;
      image = resize(crop(image, 0, 0, image.w, image.w), 32, 32);
      if (!image.rgba.some((v, i) => i % 4 === 3 && v)) return;
      paste(canvas, bleed(image), x * 32, y * 32);
      used++;
    });
  });
  return { canvas, used };
}

export function wantedPictures(paths) {
  return paths.filter((p) => /^(entity|item|items|painting|particle|environment|misc|map|models\/armor|gui\/sprites\/hud)\//.test(p)
    || p === 'gui/icons' || p === 'gui/widgets'
    || /^(block|blocks)\/destroy_stage_\d$/.test(p));
}

export function buildPak(find, oldPack) {
  const done = [];
  for (const [n, name, w, h, levels] of TEXTURES) {
    let image = entity(find, name, w, h, oldPack);
    if (!image) continue;
    let count = levels === 1 ? 1 : levels + 1;
    while (Math.min(image.w, image.h) >> (count - 1) < 1) count--;
    if (count > 1) image = bleed(image);
    done.push({ n, name, image, count });
  }
  const textures = done.length;
  const items = itemSheet(find);
  if (items.used) done.push({ n: ITEM_SHEET, name: 'items', image: items.canvas, count: 5 });
  if (!done.length) return { pak: null, textures: 0, items: 0, names: [], sheet: null };

  let size = 8;
  for (const { image, count } of done) {
    size += 8;
    for (let l = 0; l < count; l++) size += (image.w >> l) * (image.h >> l) * 4;
  }
  const pak = new Uint8Array(size);
  const view = new DataView(pak.buffer);
  pak.set([0x46, 0x50, 0x4b, 0x31]);
  view.setUint32(4, done.length);
  let at = 8;
  for (const { n, image, count } of done) {
    [n, image.w, image.h, count].forEach((v, i) => view.setUint16(at + i * 2, v));
    at += 8;
    let level = image;
    for (let l = 0; l < count; l++) {
      if (l) level = half(level);
      for (let i = 0; i < level.w * level.h; i++, at += 4) {
        pak[at] = level.rgba[i * 4 + 3];
        pak[at + 1] = level.rgba[i * 4];
        pak[at + 2] = level.rgba[i * 4 + 1];
        pak[at + 3] = level.rgba[i * 4 + 2];
      }
    }
  }
  return { pak, textures, items: items.used, names: done.map((d) => d.name), sheet: items.used ? items.canvas : null };
}
