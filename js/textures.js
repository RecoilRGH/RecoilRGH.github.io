import { ROWS } from './texrows.js';
import { COLS, ROW_COUNT, TILE, TILE_BYTES, buildRaw, candidates, indexBlockPictures } from './texcore.js';

const MAX_PICTURE = 8 * 1024 * 1024;
const MAX_SIDE = 4096;

const $ = (id) => document.getElementById(id);
let output = null;

async function inflateRaw(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

// Lists a zip without unpacking it. Returns path -> reader for that file.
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

async function convert(name, paths, read) {
  setStatus(`Reading ${name}…`);
  $('tex-result').hidden = true;
  output = null;
  const index = indexBlockPictures(paths);
  if (!index.size) {
    throw new Error('No block pictures found. A texture pack keeps them in assets/minecraft/textures/block (or textures/blocks in older packs).');
  }

  const wanted = new Set();
  for (const names of ROWS) {
    for (const entry of names) {
      if (entry) for (const option of candidates(entry)) if (index.has(option)) wanted.add(option);
    }
  }
  const pictures = new Map();
  let done = 0;
  for (const picture of wanted) {
    setStatus(`Converting ${name}… ${++done} / ${wanted.size}`);
    try {
      const decoded = await decode(await read(index.get(picture)));
      if (decoded) pictures.set(picture, decoded);
    } catch {
      // A picture that will not open is treated as missing.
    }
    if (done % 25 === 0) await new Promise((resolve) => setTimeout(resolve));
  }

  const result = buildRaw((n) => pictures.get(n) || null);
  if (!result.replaced) throw new Error('None of this pack\'s pictures matched the console\'s blocks.');
  output = result.raw;

  const side = Math.max(...[...pictures.values()].map((p) => p.w));
  $('tex-name').textContent = name;
  $('tex-stat-done').textContent = `${result.replaced} of ${result.named}`;
  $('tex-stat-size').textContent = `${side} px`;
  $('tex-stat-missing').textContent = String(result.missing.length);
  $('tex-missing').replaceChildren(...result.missing.map((m) => Object.assign(document.createElement('li'), { textContent: m })));
  $('tex-missing-box').hidden = !result.missing.length;
  drawPreview(result.raw);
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

function download() {
  if (!output) return;
  const url = URL.createObjectURL(new Blob([output], { type: 'application/octet-stream' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Faithful.raw';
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
  $('tex-save').addEventListener('click', download);
}
