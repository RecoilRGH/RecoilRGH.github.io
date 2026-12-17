import { LongArray, Tag, gunzip, gzip, nbt, readNbt, writeNbt } from './nbt.js';

const MAX_SOURCE_VOLUME = 64 * 1024 * 1024;

export class Schematic {
  constructor(width, height, length) {
    const volume = width * height * length;
    if (volume > MAX_SOURCE_VOLUME) {
      throw new Error(`The build is ${width} x ${height} x ${length}, which is too big to open here.`);
    }
    this.width = width;
    this.height = height;
    this.length = length;
    this.palette = [{ name: 'air', props: {} }];
    this.lookup = new Map([[stateKey(this.palette[0]), 0]]);
    this.blocks = new Uint16Array(volume);
    this.tileEntities = 0;
  }

  index(x, y, z) {
    return x + z * this.width + y * this.width * this.length;
  }

  stateId(state) {
    const key = stateKey(state);
    let id = this.lookup.get(key);
    if (id === undefined) {
      id = this.palette.length;
      if (id > 0xffff) throw new Error('The build uses too many different blocks.');
      this.palette.push(state);
      this.lookup.set(key, id);
    }
    return id;
  }
}

export function stateKey(state) {
  const keys = Object.keys(state.props).sort();
  if (!keys.length) return state.name;
  return `${state.name}[${keys.map((key) => `${key}=${state.props[key]}`).join(',')}]`;
}

function shortName(name) {
  return name.startsWith('minecraft:') ? name.slice(10) : name;
}

function stateFromCompound(entry) {
  const props = {};
  if (entry.Properties) {
    for (const [key, value] of Object.entries(entry.Properties)) props[key] = String(value);
  }
  return { name: shortName(String(entry.Name)), props };
}

function stateFromString(text) {
  const open = text.indexOf('[');
  const props = {};
  if (open < 0) return { name: shortName(text), props };
  for (const pair of text.slice(open + 1, text.lastIndexOf(']')).split(',')) {
    const eq = pair.indexOf('=');
    if (eq > 0) props[pair.slice(0, eq)] = pair.slice(eq + 1);
  }
  return { name: shortName(text.slice(0, open)), props };
}

export function bitsFor(paletteSize) {
  let bits = 2;
  while (1 << bits < paletteSize) bits++;
  return bits;
}

export function unpackBits(words, bits, count) {
  const out = new Uint32Array(count);
  const total = words.length * 32;
  if (count * bits > total) throw new Error('The block data is shorter than the build.');
  for (let i = 0; i < count; i++) {
    let pos = i * bits;
    let value = 0;
    let got = 0;
    while (got < bits) {
      const shift = pos & 31;
      const take = Math.min(32 - shift, bits - got);
      const mask = take === 32 ? 0xffffffff : (1 << take) - 1;
      const chunk = ((words[pos >>> 5] >>> shift) & mask) >>> 0;
      value += chunk * 2 ** got;
      got += take;
      pos += take;
    }
    out[i] = value;
  }
  return out;
}

export function packBits(values, bits) {
  const longs = Math.ceil((values.length * bits) / 64);
  const words = new Uint32Array(longs * 2);
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    const pos = i * bits;
    const shift = pos & 31;
    const word = pos >>> 5;
    words[word] = (words[word] | (value << shift)) >>> 0;
    if (shift + bits > 32) words[word + 1] = (words[word + 1] | (value >>> (32 - shift))) >>> 0;
  }
  return words;
}

function vec(compound) {
  return [compound.x | 0, compound.y | 0, compound.z | 0];
}

function readLitematic(root) {
  const regions = Object.entries(root.Regions || {});
  if (!regions.length) throw new Error('This litematic has no regions.');
  const boxes = regions.map(([name, region]) => {
    const pos = vec(region.Position || {});
    const size = vec(region.Size || {});
    const min = pos.map((p, axis) => (size[axis] < 0 ? p + size[axis] + 1 : p));
    const abs = size.map(Math.abs);
    return { name, region, min, size: abs };
  });
  const low = [0, 1, 2].map((axis) => Math.min(...boxes.map((box) => box.min[axis])));
  const high = [0, 1, 2].map((axis) => Math.max(...boxes.map((box) => box.min[axis] + box.size[axis])));
  const schematic = new Schematic(high[0] - low[0], high[1] - low[1], high[2] - low[2]);
  for (const { region, min, size } of boxes) {
    const [w, h, l] = size;
    if (!w || !h || !l) continue;
    const palette = (region.BlockStatePalette || []).map((entry) => schematic.stateId(stateFromCompound(entry)));
    const states = region.BlockStates;
    if (!(states instanceof LongArray) || !palette.length) continue;
    const values = unpackBits(states.words, bitsFor(palette.length), w * h * l);
    const [ox, oy, oz] = [min[0] - low[0], min[1] - low[1], min[2] - low[2]];
    let i = 0;
    for (let y = 0; y < h; y++) {
      for (let z = 0; z < l; z++) {
        for (let x = 0; x < w; x++, i++) {
          const id = palette[values[i]] ?? 0;
          if (id) schematic.blocks[schematic.index(ox + x, oy + y, oz + z)] = id;
        }
      }
    }
    schematic.tileEntities += (region.TileEntities || []).length;
  }
  schematic.regions = boxes.length;
  return schematic;
}

function readVarints(bytes, count) {
  const out = new Uint32Array(count);
  let pos = 0;
  for (let i = 0; i < count; i++) {
    let value = 0;
    let shift = 0;
    for (;;) {
      if (pos >= bytes.length) throw new Error('The block data is shorter than the build.');
      const byte = bytes[pos++];
      value |= (byte & 0x7f) << shift;
      if (!(byte & 0x80)) break;
      shift += 7;
      if (shift > 28) throw new Error('The block data is damaged.');
    }
    out[i] = value;
  }
  return out;
}

function readSponge(root) {
  const width = root.Width & 0xffff;
  const height = root.Height & 0xffff;
  const length = root.Length & 0xffff;
  const blocks = root.Blocks || root;
  const paletteTag = blocks.Palette;
  const data = blocks.Data || blocks.BlockData;
  if (!paletteTag || !data) throw new Error('This .schem file has no blocks.');
  const schematic = new Schematic(width, height, length);
  const palette = [];
  for (const [text, index] of Object.entries(paletteTag)) palette[index] = schematic.stateId(stateFromString(text));
  const values = readVarints(data, width * height * length);
  for (let i = 0; i < values.length; i++) schematic.blocks[i] = palette[values[i]] ?? 0;
  schematic.tileEntities = (blocks.BlockEntities || root.TileEntities || []).length;
  schematic.regions = 1;
  return schematic;
}

function readStructure(root) {
  const [width, height, length] = root.size;
  const paletteList = root.palette || (root.palettes && root.palettes[0]);
  if (!paletteList) throw new Error('This structure file has no palette.');
  const schematic = new Schematic(width, height, length);
  const palette = paletteList.map((entry) => schematic.stateId(stateFromCompound(entry)));
  for (const block of root.blocks || []) {
    const [x, y, z] = block.pos;
    if (x < 0 || y < 0 || z < 0 || x >= width || y >= height || z >= length) continue;
    schematic.blocks[schematic.index(x, y, z)] = palette[block.state] ?? 0;
    if (block.nbt) schematic.tileEntities++;
  }
  schematic.regions = 1;
  return schematic;
}

export async function readSchematic(fileBytes) {
  const { value } = readNbt(await gunzip(fileBytes));
  if (value.Regions) return { format: 'Litematica', schematic: readLitematic(value) };
  const sponge = value.Schematic || value;
  if (sponge.Width !== undefined && (sponge.Palette || sponge.Blocks)) {
    return { format: 'WorldEdit .schem', schematic: readSponge(sponge) };
  }
  if (value.size && value.blocks) return { format: 'Structure block', schematic: readStructure(value) };
  if (value.Materials || sponge.Materials) {
    throw new Error('Old MCEdit .schematic files are not supported. Save it again as .schem or .litematic.');
  }
  throw new Error('This file is not a schematic this page understands.');
}

export async function writeLitematic(build, title) {
  const { width, height, length, palette, indices } = build;
  const now = nbt.long(Date.now());
  const sizeTag = () => nbt.compound({ x: nbt.int(width), y: nbt.int(height), z: nbt.int(length) });
  const paletteTag = palette.map((state) => {
    const fields = { Name: nbt.string(`minecraft:${state.name}`) };
    const keys = Object.keys(state.props);
    if (keys.length) {
      fields.Properties = nbt.compound(Object.fromEntries(keys.map((key) => [key, nbt.string(state.props[key])])));
    }
    return nbt.compound(fields);
  });
  const region = nbt.compound({
    Position: nbt.compound({ x: nbt.int(0), y: nbt.int(0), z: nbt.int(0) }),
    Size: sizeTag(),
    BlockStatePalette: nbt.list(Tag.Compound, paletteTag),
    BlockStates: nbt.longArray(packBits(indices, bitsFor(palette.length))),
    TileEntities: nbt.list(Tag.Compound, []),
    Entities: nbt.list(Tag.Compound, []),
    PendingBlockTicks: nbt.list(Tag.Compound, []),
    PendingFluidTicks: nbt.list(Tag.Compound, []),
  });
  const root = nbt.compound({
    Version: nbt.int(6),
    MinecraftDataVersion: nbt.int(3465),
    Metadata: nbt.compound({
      Name: nbt.string(title),
      Author: nbt.string(''),
      Description: nbt.string('Ported for Minecraft Xbox 360 Edition'),
      RegionCount: nbt.int(1),
      TotalBlocks: nbt.int(build.solid),
      TotalVolume: nbt.int(width * height * length),
      EnclosingSize: sizeTag(),
      TimeCreated: now,
      TimeModified: now,
    }),
    Regions: nbt.compound({ [title]: region }),
  });
  return gzip(writeNbt('', root));
}
