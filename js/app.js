import { Kind, loadBlockMap } from './blockmap.js';
import { Limits, port } from './convert.js';
import { readSchematic, writeLitematic } from './formats.js';
import { drawTopDown } from './preview.js';
import { setupTextures } from './textures.js?v=1.4';
import { setupPixelArt } from './pixelart.js?v=1.5';

const $ = (id) => document.getElementById(id);

const KIND_LABELS = {
  [Kind.Swap]: 'Swapped',
  [Kind.Default]: 'Default facing',
  [Kind.Drop]: 'Left out',
};

const blockMap = loadBlockMap('blocks.map');
let current = null;

function setStatus(text, isError = false) {
  const status = $('status');
  status.hidden = !text;
  status.textContent = text || '';
  status.classList.toggle('error', isError);
}

function fileStem(fileName) {
  return fileName
    .replace(/\.[^.]+$/, '')
    .replace(/-[a-z0-9]{6,}$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 24)
    .replace(/_+$/, '') || 'build';
}

function cell(row, text, className) {
  const td = document.createElement('td');
  if (className) td.className = className;
  if (text instanceof Node) td.append(text);
  else td.textContent = text;
  row.append(td);
  return td;
}

function code(text) {
  const element = document.createElement('code');
  element.textContent = text;
  return element;
}

function renderChanges(changes) {
  const rows = $('change-rows');
  rows.replaceChildren();
  for (const change of changes) {
    const row = document.createElement('tr');
    cell(row, code(change.from));
    const target = cell(row, change.kind === Kind.Drop ? '' : code(change.to));
    const badge = document.createElement('span');
    badge.className = `kind ${change.kind}`;
    badge.textContent = KIND_LABELS[change.kind];
    target.append(badge);
    cell(row, change.count.toLocaleString(), 'num');
    rows.append(row);
  }
  $('changes').hidden = changes.length === 0;
}

function renderNotes(schematic, build) {
  const notes = [];
  if (schematic.regions > 1) notes.push(`${schematic.regions} regions were joined into one build.`);
  if (build.cropped) notes.push('Empty space around the build was trimmed.');
  if (build.merged) notes.push(`${build.merged} rarely used block variants were folded into a close match to stay under ${Limits.palette} types.`);
  if (build.removed) notes.push(`${build.removed} rarely used block types were left out to stay under ${Limits.palette} types.`);
  if (schematic.tileEntities) notes.push(`${schematic.tileEntities.toLocaleString()} chests, signs and similar blocks will be placed empty.`);
  const list = $('notes');
  list.replaceChildren(...notes.map((text) => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
}

function render(fileName, format, schematic, build) {
  $('result-name').textContent = fileName;
  $('result-format').textContent = format;
  $('stat-size').textContent = `${build.width} × ${build.height} × ${build.length}`;
  $('stat-blocks').textContent = build.solid.toLocaleString();
  $('stat-types').textContent = `${build.palette.length - 1} / ${Limits.palette - 1}`;
  $('stat-exact').textContent = build.exact.toLocaleString();

  const fits = build.problems.length === 0;
  $('problems').hidden = fits;
  $('problem-list').replaceChildren(...build.problems.map((text) => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
  $('preview').hidden = !fits;
  if (fits) drawTopDown($('canvas'), build);

  renderNotes(schematic, build);
  renderChanges(build.changes);
  $('save').hidden = !fits;
  $('name').value = fileStem(fileName);
  $('result').hidden = false;
}

async function open(file) {
  current = null;
  $('result').hidden = true;
  setStatus(`Reading ${file.name}…`);
  try {
    const map = await blockMap;
    const { format, schematic } = await readSchematic(new Uint8Array(await file.arrayBuffer()));
    const build = port(schematic, map);
    current = build;
    render(file.name, format, schematic, build);
    setStatus('');
  } catch (error) {
    setStatus(error.message || String(error), true);
  }
}

async function download(event) {
  event.preventDefault();
  if (!current) return;
  const name = $('name').value;
  const button = $('download');
  button.disabled = true;
  try {
    const bytes = await writeLitematic(current, name);
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${name}.litematic`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (error) {
    setStatus(error.message || String(error), true);
  } finally {
    button.disabled = false;
  }
}

function setup() {
  const drop = $('drop');
  const input = $('file');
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
    const file = event.dataTransfer.files[0];
    if (file) open(file);
  });
  $('name').addEventListener('input', (event) => {
    const field = event.target;
    field.value = field.value.toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 24);
  });
  $('save').addEventListener('submit', download);
  blockMap.catch((error) => setStatus(error.message, true));
}

function setupTabs() {
  const tabs = document.querySelectorAll('#tabs .tab');
  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      for (const other of tabs) {
        other.classList.toggle('on', other === tab);
        $(`tab-${other.dataset.tab}`).hidden = other !== tab;
      }
    });
  }
}

setup();
setupTextures();
setupPixelArt();
setupTabs();
