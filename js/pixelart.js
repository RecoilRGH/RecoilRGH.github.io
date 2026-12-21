import { writeLitematic } from './formats.js';

const COLOURS = ['white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray', 'light_gray', 'cyan',
  'purple', 'blue', 'brown', 'green', 'red', 'black'];

const SETS = {
  concrete: ['cfd5d6', 'e06100', 'a9309f', '2389c6', 'f0af15', '5ea818', 'd5658e', '36393d',
    '7d7d73', '157788', '641f9c', '2c2e8f', '603b1f', '495b24', '8e2020', '080a0f'],
  wool: ['e9ecec', 'f07613', 'bd44b3', '3aafd9', 'f8c627', '70b919', 'ed8dac', '3e4447',
    '8e8e86', '158991', '792aac', '35399d', '724728', '546d1b', 'a12722', '141519'],
  terracotta: ['d1b1a1', 'a15325', '95586c', '716c89', 'ba8523', '677534', 'a14e4e', '392a23',
    '876a61', '565b5b', '764656', '4a3b5b', '4d3323', '4c532a', '8f3d2e', '251610'],
};

const $ = (id) => document.getElementById(id);

let picture = null;
let build = null;

function rgb(text) {
  const value = parseInt(text, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function blocks(chosen) {
  return chosen.flatMap((set) => SETS[set].map((value, i) => ({ name: `${COLOURS[i]}_${set}`, colour: rgb(value) })));
}

function nearest(list, r, g, b) {
  let best = 0;
  let score = Infinity;
  for (let i = 0; i < list.length; i++) {
    const [cr, cg, cb] = list[i].colour;
    const mean = (r + cr) / 2;
    const d = (2 + mean / 256) * (r - cr) ** 2 + 4 * (g - cg) ** 2 + (2 + (255 - mean) / 256) * (b - cb) ** 2;
    if (d < score) {
      score = d;
      best = i;
    }
  }
  return best;
}

export function pictureToBlocks(data, width, height, list, dither) {
  const work = Float32Array.from(data);
  const picked = new Int16Array(width * height).fill(-1);
  const spread = (x, y, error, weight) => {
    if (x < 0 || x >= width || y >= height) return;
    const at = (y * width + x) * 4;
    for (let k = 0; k < 3; k++) work[at + k] += error[k] * weight;
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4;
      if (data[at + 3] < 128) continue;
      const colour = [0, 1, 2].map((k) => Math.max(0, Math.min(255, work[at + k])));
      const id = nearest(list, ...colour);
      picked[y * width + x] = id;
      if (!dither) continue;
      const error = colour.map((v, k) => v - list[id].colour[k]);
      spread(x + 1, y, error, 7 / 16);
      spread(x - 1, y + 1, error, 3 / 16);
      spread(x, y + 1, error, 5 / 16);
      spread(x + 1, y + 1, error, 1 / 16);
    }
  }
  return picked;
}

export function makeBuild(picked, width, height, list, flat) {
  const used = [...new Set(picked)].filter((id) => id >= 0).sort((a, b) => a - b);
  const slot = new Map(used.map((id, i) => [id, i + 1]));
  const palette = [{ name: 'air', props: {} }, ...used.map((id) => ({ name: list[id].name, props: {} }))];
  const indices = new Uint8Array(width * height);
  let solid = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const id = picked[y * width + x];
      if (id < 0) continue;
      indices[(flat ? y : height - 1 - y) * width + x] = slot.get(id);
      solid++;
    }
  }
  return { width, height: flat ? 1 : height, length: flat ? height : 1, palette, indices, solid };
}

function setStatus(text, isError = false) {
  const status = $('pix-status');
  status.hidden = !text;
  status.textContent = text || '';
  status.classList.toggle('error', isError);
}

function redraw() {
  build = null;
  $('pix-result').hidden = true;
  if (!picture) return;
  const chosen = Object.keys(SETS).filter((set) => $(`pix-${set}`).checked);
  if (!chosen.length) {
    setStatus('Tick at least one kind of block.', true);
    return;
  }
  setStatus('');
  const flat = $('pix-layout').value === 'floor';
  let width = Number($('pix-width').value);
  let height = Math.max(1, Math.round((width * picture.height) / picture.width));
  const tallest = flat ? 512 : 256;
  if (height > tallest) {
    height = tallest;
    width = Math.max(1, Math.round((height * picture.width) / picture.height));
  }
  const small = document.createElement('canvas');
  small.width = width;
  small.height = height;
  const context = small.getContext('2d', { willReadFrequently: true });
  context.imageSmoothingQuality = 'high';
  context.drawImage(picture, 0, 0, width, height);
  const list = blocks(chosen);
  const picked = pictureToBlocks(context.getImageData(0, 0, width, height).data, width, height, list, $('pix-dither').checked);
  build = makeBuild(picked, width, height, list, flat);
  if (!build.solid) {
    setStatus('That picture is completely see-through.', true);
    build = null;
    return;
  }

  const canvas = $('pix-canvas');
  canvas.width = width;
  canvas.height = height;
  const out = canvas.getContext('2d');
  const image = out.createImageData(width, height);
  picked.forEach((id, i) => {
    if (id >= 0) image.data.set([...list[id].colour, 255], i * 4);
  });
  out.putImageData(image, 0, 0);
  $('pix-stat-size').textContent = `${build.width} × ${build.height} × ${build.length}`;
  $('pix-stat-blocks').textContent = build.solid.toLocaleString();
  $('pix-stat-types').textContent = String(build.palette.length - 1);
  $('pix-result').hidden = false;
}

async function open(file) {
  setStatus(`Reading ${file.name}…`);
  try {
    picture = await createImageBitmap(file);
    $('pix-name').value = file.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '').slice(0, 24) || 'picture';
    redraw();
  } catch {
    picture = null;
    $('pix-result').hidden = true;
    setStatus('That file could not be read as a picture.', true);
  }
}

async function download(event) {
  event.preventDefault();
  if (!build) return;
  const name = $('pix-name').value;
  const bytes = await writeLitematic(build, name);
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name}.litematic`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function setupPixelArt() {
  const drop = $('pix-drop');
  const input = $('pix-file');
  input.addEventListener('change', () => {
    if (input.files[0]) open(input.files[0]);
    input.value = '';
  });
  for (const type of ['dragenter', 'dragover']) {
    drop.addEventListener(type, (event) => {
      event.preventDefault();
      drop.classList.add('over');
    });
  }
  for (const type of ['dragleave', 'drop']) {
    drop.addEventListener(type, () => drop.classList.remove('over'));
  }
  drop.addEventListener('drop', (event) => {
    event.preventDefault();
    if (event.dataTransfer.files[0]) open(event.dataTransfer.files[0]);
  });
  $('pix-width').addEventListener('input', () => {
    $('pix-width-value').textContent = $('pix-width').value;
    redraw();
  });
  for (const id of ['pix-layout', 'pix-dither', ...Object.keys(SETS).map((set) => `pix-${set}`)]) {
    $(id).addEventListener('change', redraw);
  }
  $('pix-name').addEventListener('input', (event) => {
    const field = event.target;
    field.value = field.value.toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 24);
  });
  $('pix-save').addEventListener('submit', download);
}
