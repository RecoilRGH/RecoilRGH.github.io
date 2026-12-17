import { Kind } from './blockmap.js';
import { stateKey } from './formats.js';

export const Limits = {
  width: 512,
  height: 256,
  length: 512,
  volume: 4000000,
  palette: 255,
  textBytes: 32000,
};

const textBytes = (state) =>
  state.name.length + 2 + Object.entries(state.props).reduce((sum, [k, v]) => sum + k.length + v.length + 2, 0);

function bounds(schematic, solid) {
  const { width, height, length, blocks } = schematic;
  const low = [width, height, length];
  const high = [-1, -1, -1];
  let i = 0;
  for (let y = 0; y < height; y++) {
    for (let z = 0; z < length; z++) {
      for (let x = 0; x < width; x++, i++) {
        if (!solid[blocks[i]]) continue;
        if (x < low[0]) low[0] = x;
        if (x > high[0]) high[0] = x;
        if (y < low[1]) low[1] = y;
        if (y > high[1]) high[1] = y;
        if (z < low[2]) low[2] = z;
        if (z > high[2]) high[2] = z;
      }
    }
  }
  if (high[0] < 0) return null;
  return { low, size: [high[0] - low[0] + 1, high[1] - low[1] + 1, high[2] - low[2] + 1] };
}

function reduce(states, counts) {
  const target = states.map((_, id) => id);
  const alive = new Set(states.keys());
  let merged = 0;
  let removed = 0;
  const textTotal = () => [...alive].reduce((sum, id) => sum + textBytes(states[id]), 0);
  while (alive.size > Limits.palette || textTotal() > Limits.textBytes) {
    let weakest = -1;
    for (const id of alive) {
      if (id && (weakest < 0 || counts[id] < counts[weakest])) weakest = id;
    }
    let best = 0;
    for (const id of alive) {
      if (id !== weakest && id && states[id].name === states[weakest].name && (!best || counts[id] > counts[best])) {
        best = id;
      }
    }
    alive.delete(weakest);
    counts[best] += counts[weakest];
    for (let id = 0; id < target.length; id++) {
      if (target[id] === weakest) target[id] = best;
    }
    if (best) merged++;
    else removed++;
  }
  return { target, alive, merged, removed };
}

export function port(schematic, blockMap) {
  const resolved = schematic.palette.map((state) => blockMap.resolve(state));
  const solid = resolved.map((entry) => entry.kind !== Kind.Air && entry.kind !== Kind.Drop);
  const box = bounds(schematic, solid);
  if (!box) throw new Error('Nothing in this build can be placed on the console.');

  const outStates = [{ name: 'air', props: {} }];
  const outLookup = new Map([['air', 0]]);
  const sourceToOut = resolved.map((entry) => {
    if (entry.kind === Kind.Air || entry.kind === Kind.Drop) return 0;
    const state = { name: entry.name, props: entry.props };
    const key = stateKey(state);
    if (!outLookup.has(key)) {
      outLookup.set(key, outStates.length);
      outStates.push(state);
    }
    return outLookup.get(key);
  });

  const [width, height, length] = box.size;
  const [ox, oy, oz] = box.low;
  const volume = width * height * length;

  const problems = [];
  if (width > Limits.width || length > Limits.length) {
    problems.push(`It is ${width} x ${length} blocks across. The console limit is ${Limits.width} x ${Limits.length}.`);
  }
  if (height > Limits.height) {
    problems.push(`It is ${height} blocks tall. The console limit is ${Limits.height}.`);
  }
  if (volume > Limits.volume) {
    problems.push(`Its box holds ${volume.toLocaleString()} blocks. The limit is ${Limits.volume.toLocaleString()}.`);
  }
  const fits = problems.length === 0;

  const sourceCounts = new Float64Array(schematic.palette.length);
  const counts = new Float64Array(outStates.length);
  const raw = fits ? new Uint32Array(volume) : null;
  let i = 0;
  for (let y = 0; y < height; y++) {
    for (let z = 0; z < length; z++) {
      for (let x = 0; x < width; x++, i++) {
        const source = schematic.blocks[schematic.index(ox + x, oy + y, oz + z)];
        const out = sourceToOut[source];
        sourceCounts[source]++;
        counts[out]++;
        if (raw) raw[i] = out;
      }
    }
  }

  const { target, alive, merged, removed } = reduce(outStates, counts);
  const order = [...alive].sort((a, b) => (a === 0 ? -1 : b === 0 ? 1 : counts[b] - counts[a]));
  const finalIndex = new Int32Array(outStates.length).fill(-1);
  order.forEach((id, index) => {
    finalIndex[id] = index;
  });
  const palette = order.map((id) => outStates[id]);
  const indices = raw ? new Uint8Array(volume) : null;
  for (let k = 0; raw && k < volume; k++) indices[k] = finalIndex[target[raw[k]]];

  const changes = new Map();
  let exact = 0;
  schematic.palette.forEach((state, id) => {
    const entry = resolved[id];
    const count = sourceCounts[id];
    if (!count || entry.kind === Kind.Air) return;
    if (entry.kind === Kind.Exact) {
      exact++;
      return;
    }
    const key = `${state.name}|${entry.kind}|${entry.name}`;
    const change = changes.get(key) || { from: state.name, to: entry.name, kind: entry.kind, count: 0 };
    change.count += count;
    changes.set(key, change);
  });

  return {
    width,
    height,
    length,
    palette,
    indices,
    solid: volume - counts[0],
    cropped: width !== schematic.width || height !== schematic.height || length !== schematic.length,
    exact,
    changes: [...changes.values()].sort((a, b) => b.count - a.count),
    merged,
    removed,
    problems,
  };
}
