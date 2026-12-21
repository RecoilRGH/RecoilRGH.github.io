import { HUD } from './huddata.js?v=1.4';
import { picture, crop, resize, paste } from './pakcore.js?v=1.4';

const icon = (x, y) => ['gui/icons', x, y, 9, 9];
const OLD = {
  container: icon(16, 0), container_blinking: icon(25, 0),
  full: icon(52, 0), half: icon(61, 0), full_blinking: icon(70, 0), half_blinking: icon(79, 0),
  poisoned_full: icon(88, 0), poisoned_half: icon(97, 0),
  poisoned_full_blinking: icon(106, 0), poisoned_half_blinking: icon(115, 0),
  withered_full: icon(124, 0), withered_half: icon(133, 0),
  withered_full_blinking: icon(142, 0), withered_half_blinking: icon(151, 0),
  absorbing_full: icon(160, 0), absorbing_half: icon(169, 0),
  vehicle_full: icon(88, 9), vehicle_half: icon(97, 9),
  armor_empty: icon(16, 9), armor_half: icon(25, 9), armor_full: icon(34, 9),
  air: icon(16, 18), air_bursting: icon(25, 18),
  food_empty: icon(16, 27), food_full: icon(52, 27), food_half: icon(61, 27),
  food_full_hunger: icon(88, 27), food_half_hunger: icon(97, 27), food_empty_hunger: icon(133, 27),
  experience_bar_background: ['gui/icons', 0, 64, 182, 5], experience_bar_progress: ['gui/icons', 0, 69, 182, 5],
  jump_bar_background: ['gui/icons', 0, 84, 182, 5], jump_bar_progress: ['gui/icons', 0, 89, 182, 5],
  hotbar: ['gui/widgets', 0, 0, 182, 22], hotbar_selection: ['gui/widgets', 0, 22, 24, 24],
};

function oldArmor(name) {
  const [kind, file] = name.split('/');
  const layer = kind === 'humanoid' ? 1 : 2;
  const [material, overlay] = file.split('_');
  return `models/armor/${material}_layer_${layer}${overlay === 'overlay' ? '_overlay' : ''}`;
}

function source(find, group, name) {
  if (group === 'armor') return find(`entity/equipment/${name}`) || find(oldArmor(name));
  const modern = find(group === 'heart' ? `gui/sprites/hud/heart/${name}` : `gui/sprites/hud/${name}`);
  if (modern) return modern;
  const [path, x, y, w, h] = OLD[name];
  const sheet = find(path);
  if (!sheet || sheet.w % 256 || sheet.w !== sheet.h) return null;
  const scale = sheet.w / 256;
  const cut = crop(sheet, x * scale, y * scale, w * scale, h * scale);
  return cut.rgba.some((v, i) => i % 4 === 3 && v) ? cut : null;
}

function tinted(image, how) {
  const out = picture(image.w, image.h);
  for (let i = 0; i < image.rgba.length; i += 4) {
    let [r, g, b] = image.rgba.subarray(i, i + 3);
    const grey = Math.floor((r * 30 + g * 59 + b * 11) / 100);
    if (how === 'light') [r, g, b] = [r, g, b].map((v) => v + Math.floor(((255 - v) * 2) / 5));
    else if (how === 'faded') [r, g, b] = [r, g, b].map((v) => (v + 2 * grey + 150) >> 2);
    else if (grey < 20) r = g = b = 255;
    out.rgba.set([r, g, b, image.rgba[i + 3]], i);
  }
  return out;
}

function taller(image, height) {
  const out = picture(image.w, height);
  const half = image.h >> 1;
  const extra = height - image.h;
  paste(out, crop(image, 0, 0, image.w, half + extra), 0, 0);
  paste(out, crop(image, 0, half, image.w, image.h - half), 0, half + extra);
  return out;
}

export function buildHud(find) {
  const done = [];
  for (const [mark, w, h, group, name, tint] of HUD) {
    let image = source(find, group, name);
    if (!image) continue;
    if (name === 'hotbar_selection') {
      const scale = image.w / w;
      if (Number.isInteger(scale) && image.h === scale * 23) image = taller(image, scale * 24);
    }
    if (Math.abs(image.w * h - image.h * w) > image.h) continue;
    image = resize(image, w * 2, h * 2);
    if (tint) image = tinted(image, tint);
    done.push({ mark, w, h, group, name, image });
  }
  if (!done.length) return { hud: null, count: 0, pictures: [] };

  const hud = new Uint8Array(8 + done.reduce((n, d) => n + 8 + d.image.rgba.length, 0));
  const view = new DataView(hud.buffer);
  hud.set([0x46, 0x48, 0x55, 0x31]);
  view.setUint32(4, done.length);
  let at = 8;
  for (const { mark, w, h, image } of done) {
    view.setUint32(at, mark);
    view.setUint16(at + 4, w);
    view.setUint16(at + 6, h);
    at += 8;
    for (let i = 0; i < image.rgba.length; i += 4, at += 4) {
      hud[at] = image.rgba[i + 3];
      hud[at + 1] = image.rgba[i];
      hud[at + 2] = image.rgba[i + 1];
      hud[at + 3] = image.rgba[i + 2];
    }
  }
  return { hud, count: done.length, pictures: done };
}
