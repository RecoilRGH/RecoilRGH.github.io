import { ROWS } from './texrows.js';
import { COLS, ROW_COUNT, TILE, TILE_BYTES, buildRaw, candidates, indexBlockPictures } from './texcore.js';
import { buildPak, wantedPictures } from './pakcore.js?v=1.4';
import { buildHud } from './hudcore.js?v=1.4';

const MAX_PICTURE = 8 * 1024 * 1024;
const MAX_SIDE = 4096;

const $ = (id) => document.getElementById(id);
let output = null;

async function inflateRaw(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function openZip(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) { end = i; break; }
  }
  if (end < 0) throw new Error('This is not a zip file.');
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const files = new Map();
  for (let n = 0; n < count; n++) {
    if (view.getUint32(at, true) !== 0x02014b50) break;
    const method = view.getUint16(at + 10, true);
    const packed = view.getUint32(at + 20, true);
    const size = view.getUint32(at + 24, true);
    const nameLength = view.getUint16(at + 28, true);
    const extra = view.getUint16(at + 30, true);
    const comment = view.getUint16(at + 32, true);
    const local = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength));
    at += 46 + nameLength + extra + comment;
    if (name.endsWith('/') || (method !== 0 && method !== 8) || size > MAX_PICTURE || packed > MAX_PICTURE) continue;
    files.set(name, async () => {
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const raw = bytes.subarray(start, start + packed);
      return method === 0 ? raw : inflateRaw(raw);
    });
  }
  return files;
}

async function decode(bytes) {
  const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }), {
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  });
  if (bitmap.width < 4 || bitmap.width > MAX_SIDE || bitmap.height < 4 || bitmap.height > MAX_SIDE * 4) {
    bitmap.close();
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(bitmap, 0, 0);
  const data = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
  const picture = { rgba: data, w: bitmap.width, h: bitmap.height };
  bitmap.close();
  return picture;
}

function setStatus(text, isError = false) {
  const status = $('tex-status');
  status.hidden = !text;
  status.textContent = text || '';
  status.classList.toggle('error', isError);
}

function drawPreview(raw) {
  const canvas = $('tex-canvas');
  canvas.width = COLS * TILE;
  canvas.height = ROW_COUNT * TILE;
  const context = canvas.getContext('2d');
  const image = context.createImageData(canvas.width, canvas.height);
  for (let row = 0; row < ROW_COUNT; row++) {
    for (let column = 0; column < COLS; column++) {
      const base = (row * COLS + column) * TILE_BYTES;
      for (let y = 0; y < TILE; y++) {
        for (let x = 0; x < TILE; x++) {
          const from = base + (y * TILE + x) * 4;
          const to = ((row * TILE + y) * canvas.width + column * TILE + x) * 4;
          const a = raw[from];
          const checker = ((x >> 3) + (y >> 3)) & 1 ? 70 : 54;
          image.data[to] = (raw[from + 1] * a + checker * (255 - a)) / 255;
          image.data[to + 1] = (raw[from + 2] * a + checker * (255 - a)) / 255;
          image.data[to + 2] = (raw[from + 3] * a + checker * (255 - a)) / 255;
          image.data[to + 3] = 255;
        }
      }
    }
  }
  context.putImageData(image, 0, 0);
}

function indexPictures(paths) {
  const out = new Map();
  for (const path of [...paths].sort((a, b) => a.length - b.length)) {
    const clean = path.replace(/\\/g, '/');
    const match = /(?:^|\/)textures\/(.+)\.png$/i.exec(clean);
    const space = /(?:^|\/)assets\/([^/]+)\//i.exec(clean);
    if (!match || (space && space[1].toLowerCase() !== 'minecraft')) continue;
    const key = match[1].toLowerCase();
    if (!out.has(key)) out.set(key, path);
  }
  return out;
}

function drawItems(sheet) {
  const canvas = $('tex-items');
  canvas.width = sheet.w;
  canvas.height = sheet.h;
  canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(sheet.rgba), sheet.w, sheet.h), 0, 0);
}

function drawHud(pictures) {
  const canvas = $('tex-hud');
  canvas.width = 512;
  const places = [];
  let x = 4, y = 4, row = 0;
  for (const { image } of pictures) {
    const scale = image.w <= 48 ? 2 : 1;
    const w = image.w * scale, h = image.h * scale;
    if (x + w > canvas.width - 4) { x = 4; y += row + 4; row = 0; }
    places.push([image, x, y, w, h]);
    x += w + 4;
    row = Math.max(row, h);
  }
  canvas.height = y + row + 4;
  const context = canvas.getContext('2d');
  context.imageSmoothingEnabled = false;
  for (const [image, px, py, w, h] of places) {
    const small = document.createElement('canvas');
    small.width = image.w;
    small.height = image.h;
    small.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(image.rgba), image.w, image.h), 0, 0);
    context.drawImage(small, px, py, w, h);
  }
}

async function convert(name, paths, read) {
  setStatus(`Reading ${name}…`);
  $('tex-result').hidden = true;
  output = null;
  const index = indexBlockPictures(paths);
  const all = indexPictures(paths);
  if (!all.size) {
    throw new Error('No pictures found. A Java texture pack keeps them in assets/minecraft/textures.');
  }

  const wanted = new Set();
  for (const names of ROWS) {
    for (const entry of names) {
      if (entry) for (const option of candidates(entry)) if (index.has(option)) wanted.add(option);
    }
  }
  const others = wantedPictures([...all.keys()]);
  const total = wanted.size + others.length;
  let done = 0;
  const load = async (into, key, path) => {
    setStatus(`Converting ${name}… ${++done} / ${total}`);
    try {
      const decoded = await decode(await read(path));
      if (decoded) into.set(key, decoded);
    } catch {
    }
    if (done % 25 === 0) await new Promise((resolve) => setTimeout(resolve));
  };
  const pictures = new Map();
  for (const picture of wanted) await load(pictures, picture, index.get(picture));
  const entities = new Map();
  for (const key of others) await load(entities, key, all.get(key));

  setStatus(`Building ${name}…`);
  await new Promise((resolve) => setTimeout(resolve, 30));
  const result = buildRaw((n) => pictures.get(n) || null);
  const oldPack = [...all.keys()].some((k) => k.startsWith('blocks/') || k.startsWith('items/'));
  const pak = buildPak((path) => entities.get(path) || null, oldPack);
  const hud = buildHud((path) => entities.get(path) || null);
  if (!result.replaced && !pak.pak && !hud.hud) throw new Error('None of this pack\'s pictures matched anything on the console.');
  output = { raw: result.raw, pak: pak.pak, hud: hud.hud };

  const side = Math.max(...[...pictures.values(), ...entities.values()].map((p) => Math.min(p.w, p.h)));
  $('tex-name').textContent = name;
  $('tex-pack-name').value = packName(name);
  $('tex-stat-done').textContent = `${result.replaced} of ${result.named}`;
  $('tex-stat-size').textContent = `${side} px`;
  $('tex-stat-missing').textContent = String(result.missing.length);
  $('tex-missing').replaceChildren(...result.missing.map((m) => Object.assign(document.createElement('li'), { textContent: m })));
  $('tex-missing-box').hidden = !result.missing.length;
  drawPreview(result.raw);
  $('tex-stat-mobs').textContent = String(pak.textures);
  $('tex-stat-items').textContent = String(pak.items);
  $('tex-mobs').replaceChildren(...pak.names.filter((n) => n !== 'items')
    .map((n) => Object.assign(document.createElement('li'), { textContent: n })));
  $('tex-mobs-box').hidden = !pak.textures;
  $('tex-items-box').hidden = !pak.sheet;
  if (pak.sheet) drawItems(pak.sheet);
  $('tex-stat-hud').textContent = String(hud.count);
  $('tex-hud-box').hidden = !hud.hud;
  if (hud.hud) drawHud(hud.pictures);
  $('tex-result').hidden = false;
  setStatus('');
}

async function openFiles(files) {
  try {
    const list = [...files];
    if (!list.length) return;
    const zip = list.length === 1 && /\.(zip|jar)$/i.test(list[0].name);
    if (zip) {
      const entries = openZip(new Uint8Array(await list[0].arrayBuffer()));
      await convert(list[0].name.replace(/\.[^.]+$/, ''), [...entries.keys()], (path) => entries.get(path)());
    } else {
      if (!list.some((f) => f.webkitRelativePath)) throw new Error('Drop a .zip here, or use Choose folder to pick an unzipped pack.');
      const byPath = new Map(list.map((f) => [f.webkitRelativePath || f.name, f]));
      const root = (list[0].webkitRelativePath || '').split('/')[0] || 'pack';
      await convert(root, [...byPath.keys()], async (path) => new Uint8Array(await byPath.get(path).arrayBuffer()));
    }
  } catch (error) {
    $('tex-result').hidden = true;
    setStatus(error.message || String(error), true);
  }
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

async function deflateRaw(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function makeZip(files) {
  const entries = [];
  for (const [path, data] of files) {
    entries.push({ name: new TextEncoder().encode(path), data, packed: await deflateRaw(data), crc: crc32(data) });
  }
  const localSize = entries.reduce((n, e) => n + 30 + e.name.length + e.packed.length, 0);
  const centralSize = entries.reduce((n, e) => n + 46 + e.name.length, 0);
  const out = new Uint8Array(localSize + centralSize + 22);
  const view = new DataView(out.buffer);
  const common = (at, e) => {
    view.setUint16(at, 20, true);
    view.setUint16(at + 4, 8, true);
    view.setUint16(at + 8, 33, true);
    view.setUint32(at + 10, e.crc, true);
    view.setUint32(at + 14, e.packed.length, true);
    view.setUint32(at + 18, e.data.length, true);
    view.setUint16(at + 22, e.name.length, true);
  };
  let at = 0;
  for (const e of entries) {
    e.offset = at;
    view.setUint32(at, 0x04034b50, true);
    common(at + 4, e);
    out.set(e.name, at + 30);
    out.set(e.packed, at + 30 + e.name.length);
    at += 30 + e.name.length + e.packed.length;
  }
  for (const e of entries) {
    view.setUint32(at, 0x02014b50, true);
    view.setUint16(at + 4, 20, true);
    common(at + 6, e);
    view.setUint32(at + 42, e.offset, true);
    out.set(e.name, at + 46);
    at += 46 + e.name.length;
  }
  view.setUint32(at, 0x06054b50, true);
  view.setUint16(at + 8, entries.length, true);
  view.setUint16(at + 10, entries.length, true);
  view.setUint32(at + 12, centralSize, true);
  view.setUint32(at + 16, localSize, true);
  return out;
}

export function packName(text) {
  return text.replace(/[^A-Za-z0-9_\- ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
}

async function download(event) {
  event.preventDefault();
  if (!output) return;
  const name = packName($('tex-pack-name').value);
  if (!name) {
    setStatus('Give the pack a name first.', true);
    return;
  }
  setStatus('');
  const files = [[`${name}/Blocks.raw`, output.raw]];
  if (output.pak) files.push([`${name}/Entities.pak`, output.pak]);
  if (output.hud) files.push([`${name}/HUD.bin`, output.hud]);
  const zip = await makeZip(files);
  const url = URL.createObjectURL(new Blob([zip], { type: 'application/zip' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name}.zip`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function setupTextures() {
  const drop = $('tex-drop');
  for (const id of ['tex-file', 'tex-folder']) {
    const input = $(id);
    input.addEventListener('change', () => {
      openFiles(input.files);
      input.value = '';
    });
  }
  for (const type of ['dragenter', 'dragover']) {
    drop.addEventListener(type, (e) => { e.preventDefault(); drop.classList.add('over'); });
  }
  for (const type of ['dragleave', 'drop']) drop.addEventListener(type, () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    openFiles(e.dataTransfer.files);
  });
  $('tex-save').addEventListener('submit', download);
}
