const DYES = {
  white: '#e9ecec', orange: '#f07613', magenta: '#bd44b3', light_blue: '#3aafd9', yellow: '#f8c627', lime: '#70b919',
  pink: '#ed8dac', gray: '#3e4447', light_gray: '#8e8e86', cyan: '#158991', purple: '#792aac', blue: '#35399d',
  brown: '#724728', green: '#546d1b', red: '#a12722', black: '#141519', silver: '#8e8e86',
};

const WOODS = {
  dark_oak: '#4b321a', oak: '#a7834f', spruce: '#6f5233', birch: '#d7c185', jungle: '#a5754d', acacia: '#ad5d32',
  cherry: '#e4b3ad', mangrove: '#7a3631', bamboo: '#cdb94c', crimson: '#6e3249', warped: '#2b6963',
};

const MATERIALS = [
  ['water', '#3f76e4'], ['lava', '#d4590f'], ['leaves', '#4a7d2b'], ['grass', '#5f9b3a'], ['moss', '#5c7a2c'],
  ['vine', '#4a7d2b'], ['red_sand', '#be6621'], ['sand', '#dbcf9a'], ['snow', '#f2f6f8'], ['ice', '#9fc0f5'],
  ['glass', '#c7e3ec'], ['glowstone', '#f9d49c'], ['lantern', '#acc8be'], ['torch', '#ffd85a'], ['quartz', '#ece6df'],
  ['prismarine', '#5fa195'], ['purpur', '#a97ea9'], ['end_stone', '#dee3a2'], ['nether', '#3c1d22'],
  ['netherrack', '#723232'], ['brick', '#965a4a'], ['terracotta', '#985f45'], ['obsidian', '#15111f'],
  ['dirt', '#866043'], ['farmland', '#6b4a2b'], ['gravel', '#837f7e'], ['clay', '#a0a6b3'], ['gold', '#f6d23d'],
  ['iron', '#dcdcdc'], ['diamond', '#62dbd5'], ['emerald', '#2ece60'], ['lapis', '#25509b'], ['redstone', '#a01b0f'],
  ['coal', '#1e1e1e'], ['hay', '#b5970c'], ['pumpkin', '#c2731b'], ['melon', '#6f9b26'], ['cactus', '#5a8a2a'],
  ['granite', '#956755'], ['diorite', '#bdbcbd'], ['andesite', '#888889'], ['sandstone', '#d8cb9b'],
  ['bookshelf', '#7a5b36'], ['chest', '#a5782f'], ['furnace', '#686868'], ['wool', '#e9ecec'],
  ['cobblestone', '#7a7a7a'], ['stone', '#7d7d7d'],
];

const FALLBACK = '#8f8f8f';

function hex(colour) {
  const value = parseInt(colour.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export function colourOf(name) {
  for (const [dye, colour] of Object.entries(DYES)) {
    if (name.startsWith(`${dye}_`)) return hex(colour);
  }
  const bare = name.replace(/^stripped_/, '');
  for (const [wood, colour] of Object.entries(WOODS)) {
    if (bare.startsWith(`${wood}_`) && !bare.endsWith('_leaves')) return hex(colour);
  }
  const material = MATERIALS.find(([word]) => name.includes(word));
  return hex(material ? material[1] : FALLBACK);
}

export function drawTopDown(canvas, build) {
  const { width, height, length, palette, indices } = build;
  const colours = palette.map((state) => colourOf(state.name));
  const top = new Int16Array(width * length).fill(-1);
  const tops = new Uint8Array(width * length);
  const layer = width * length;
  for (let y = height - 1; y >= 0; y--) {
    for (let column = 0; column < layer; column++) {
      if (top[column] >= 0) continue;
      const id = indices[y * layer + column];
      if (id) {
        top[column] = y;
        tops[column] = id;
      }
    }
  }
  canvas.width = width;
  canvas.height = length;
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, length);
  for (let z = 0; z < length; z++) {
    for (let x = 0; x < width; x++) {
      const column = z * width + x;
      const at = column * 4;
      if (top[column] < 0) {
        image.data[at + 3] = 0;
        continue;
      }
      const north = z > 0 ? top[column - width] : top[column];
      const relief = top[column] > north ? 1.12 : top[column] < north ? 0.82 : 1;
      const depth = 0.7 + (0.3 * top[column]) / Math.max(1, height - 1);
      const [r, g, b] = colours[tops[column]];
      image.data[at] = Math.min(255, r * relief * depth);
      image.data[at + 1] = Math.min(255, g * relief * depth);
      image.data[at + 2] = Math.min(255, b * relief * depth);
      image.data[at + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
}
