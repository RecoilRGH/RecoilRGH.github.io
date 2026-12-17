export const Tag = {
  End: 0,
  Byte: 1,
  Short: 2,
  Int: 3,
  Long: 4,
  Float: 5,
  Double: 6,
  ByteArray: 7,
  String: 8,
  List: 9,
  Compound: 10,
  IntArray: 11,
  LongArray: 12,
};

export class LongArray {
  constructor(words) {
    this.words = words;
  }

  get length() {
    return this.words.length / 2;
  }
}

export async function gunzip(bytes) {
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes;
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function gzip(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

class Reader {
  constructor(bytes) {
    this.bytes = bytes;
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    this.pos = 0;
    this.text = new TextDecoder();
  }

  need(count) {
    if (this.pos + count > this.bytes.length) throw new Error('The file ends too early.');
  }

  u8() {
    this.need(1);
    return this.bytes[this.pos++];
  }

  i8() {
    this.need(1);
    return this.view.getInt8(this.pos++);
  }

  i16() {
    this.need(2);
    const value = this.view.getInt16(this.pos);
    this.pos += 2;
    return value;
  }

  u16() {
    this.need(2);
    const value = this.view.getUint16(this.pos);
    this.pos += 2;
    return value;
  }

  i32() {
    this.need(4);
    const value = this.view.getInt32(this.pos);
    this.pos += 4;
    return value;
  }

  count() {
    const value = this.i32();
    if (value < 0) throw new Error('The file has a negative length.');
    return value;
  }

  string() {
    const length = this.u16();
    this.need(length);
    const value = this.text.decode(this.bytes.subarray(this.pos, this.pos + length));
    this.pos += length;
    return value;
  }

  payload(type, depth) {
    if (depth > 512) throw new Error('The file is nested too deeply.');
    switch (type) {
      case Tag.Byte:
        return this.i8();
      case Tag.Short:
        return this.i16();
      case Tag.Int:
        return this.i32();
      case Tag.Long: {
        this.need(8);
        const value = this.view.getBigInt64(this.pos);
        this.pos += 8;
        return value;
      }
      case Tag.Float: {
        this.need(4);
        const value = this.view.getFloat32(this.pos);
        this.pos += 4;
        return value;
      }
      case Tag.Double: {
        this.need(8);
        const value = this.view.getFloat64(this.pos);
        this.pos += 8;
        return value;
      }
      case Tag.ByteArray: {
        const length = this.count();
        this.need(length);
        const value = this.bytes.slice(this.pos, this.pos + length);
        this.pos += length;
        return value;
      }
      case Tag.String:
        return this.string();
      case Tag.List: {
        const itemType = this.u8();
        const length = this.count();
        const items = [];
        for (let i = 0; i < length; i++) items.push(this.payload(itemType, depth + 1));
        return items;
      }
      case Tag.Compound: {
        const value = Object.create(null);
        for (;;) {
          const childType = this.u8();
          if (childType === Tag.End) return value;
          const name = this.string();
          value[name] = this.payload(childType, depth + 1);
        }
      }
      case Tag.IntArray: {
        const length = this.count();
        this.need(length * 4);
        const value = new Int32Array(length);
        for (let i = 0; i < length; i++) value[i] = this.view.getInt32(this.pos + i * 4);
        this.pos += length * 4;
        return value;
      }
      case Tag.LongArray: {
        const length = this.count();
        this.need(length * 8);
        const words = new Uint32Array(length * 2);
        for (let i = 0; i < length; i++) {
          words[i * 2 + 1] = this.view.getUint32(this.pos + i * 8);
          words[i * 2] = this.view.getUint32(this.pos + i * 8 + 4);
        }
        this.pos += length * 8;
        return new LongArray(words);
      }
      default:
        throw new Error(`Unknown NBT tag ${type}.`);
    }
  }
}

export function readNbt(bytes) {
  const reader = new Reader(bytes);
  const type = reader.u8();
  if (type !== Tag.Compound) throw new Error('This is not an NBT file.');
  const name = reader.string();
  return { name, value: reader.payload(Tag.Compound, 0) };
}

export const nbt = {
  byte: (value) => ({ type: Tag.Byte, value }),
  short: (value) => ({ type: Tag.Short, value }),
  int: (value) => ({ type: Tag.Int, value }),
  long: (value) => ({ type: Tag.Long, value: BigInt(value) }),
  byteArray: (value) => ({ type: Tag.ByteArray, value }),
  string: (value) => ({ type: Tag.String, value }),
  list: (itemType, items) => ({ type: Tag.List, itemType, value: items }),
  compound: (fields) => ({ type: Tag.Compound, value: fields }),
  longArray: (words) => ({ type: Tag.LongArray, value: words }),
};

class Writer {
  constructor() {
    this.bytes = new Uint8Array(1 << 16);
    this.view = new DataView(this.bytes.buffer);
    this.pos = 0;
    this.text = new TextEncoder();
  }

  room(count) {
    if (this.pos + count <= this.bytes.length) return;
    let size = this.bytes.length * 2;
    while (size < this.pos + count) size *= 2;
    const grown = new Uint8Array(size);
    grown.set(this.bytes.subarray(0, this.pos));
    this.bytes = grown;
    this.view = new DataView(grown.buffer);
  }

  u8(value) {
    this.room(1);
    this.bytes[this.pos++] = value;
  }

  i16(value) {
    this.room(2);
    this.view.setInt16(this.pos, value);
    this.pos += 2;
  }

  i32(value) {
    this.room(4);
    this.view.setInt32(this.pos, value);
    this.pos += 4;
  }

  string(value) {
    const encoded = this.text.encode(value);
    if (encoded.length > 0xffff) throw new Error('A text value is too long for NBT.');
    this.room(2 + encoded.length);
    this.view.setUint16(this.pos, encoded.length);
    this.bytes.set(encoded, this.pos + 2);
    this.pos += 2 + encoded.length;
  }

  payload(node) {
    switch (node.type) {
      case Tag.Byte:
        this.u8(node.value & 0xff);
        break;
      case Tag.Short:
        this.i16(node.value);
        break;
      case Tag.Int:
        this.i32(node.value);
        break;
      case Tag.Long:
        this.room(8);
        this.view.setBigInt64(this.pos, node.value);
        this.pos += 8;
        break;
      case Tag.ByteArray:
        this.i32(node.value.length);
        this.room(node.value.length);
        this.bytes.set(node.value, this.pos);
        this.pos += node.value.length;
        break;
      case Tag.String:
        this.string(node.value);
        break;
      case Tag.List:
        this.u8(node.value.length ? node.itemType : Tag.End);
        this.i32(node.value.length);
        for (const item of node.value) this.payload(item);
        break;
      case Tag.Compound:
        for (const [name, child] of Object.entries(node.value)) {
          this.u8(child.type);
          this.string(name);
          this.payload(child);
        }
        this.u8(Tag.End);
        break;
      case Tag.LongArray: {
        const words = node.value;
        const length = words.length / 2;
        this.i32(length);
        this.room(length * 8);
        for (let i = 0; i < length; i++) {
          this.view.setUint32(this.pos, words[i * 2 + 1]);
          this.view.setUint32(this.pos + 4, words[i * 2]);
          this.pos += 8;
        }
        break;
      }
      default:
        throw new Error(`Cannot write NBT tag ${node.type}.`);
    }
  }
}

export function writeNbt(name, root) {
  const writer = new Writer();
  writer.u8(Tag.Compound);
  writer.string(name);
  writer.payload(root);
  return writer.bytes.slice(0, writer.pos);
}
