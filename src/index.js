// Registry of all generators. Explicit imports (rather than a directory scan) so the
// same file works in Node and in a browser bundle.
import { parseBool } from './map.js';
import cylinder from './generators/cylinder.js';
import cylinderCap from './generators/cylinder-cap.js';
import disc from './generators/disc.js';
import gear from './generators/gear.js';
import pipe from './generators/pipe.js';
import offsetPipe from './generators/offset-pipe.js';
import pipeShingles from './generators/pipe-shingles.js';
import cylinderShingles from './generators/cylinder-shingles.js';
import bowl from './generators/bowl.js';
import volcano from './generators/volcano.js';
import overlappingVolcano from './generators/overlapping-volcano.js';
import funnel from './generators/funnel.js';
import offsetCylinder from './generators/offset-cylinder.js';
import corkscrew from './generators/corkscrew.js';
import corkscrewCap from './generators/corkscrew-cap.js';
import corkscrewTiles from './generators/corkscrew-tiles.js';
import corkscrewShingles from './generators/corkscrew-shingles.js';
import sineWave from './generators/sine-wave.js';
import extrudeRadiusFactor from './generators/extrude-radius-factor.js';

export const groups = [
  { title: 'Basic shapes', generators: [cylinder, cylinderCap, disc, gear] },
  { title: 'Ramps and pipes', generators: [pipe, offsetPipe, pipeShingles, cylinderShingles] },
  { title: 'Bowls and volcanoes', generators: [bowl, volcano, overlappingVolcano, funnel, offsetCylinder] },
  { title: 'Corkscrews', generators: [corkscrew, corkscrewCap, corkscrewTiles, corkscrewShingles] },
  { title: 'Terrain', generators: [sineWave] },
  { title: 'Tools', generators: [extrudeRadiusFactor] },
];

export const generators = groups.flatMap((g) => g.generators);

export function getGenerator(id) {
  return generators.find((g) => g.id === String(id).toLowerCase());
}

// Turn positional string args (same order as the original Java CLI) into a
// typed parameter object. Booleans follow Java's Boolean.valueOf: only "true"
// (any case) is true.
export function parseArgs(gen, argv) {
  if (argv.length < gen.params.length) {
    throw new Error(`${gen.id} needs ${gen.params.length} arguments: ${gen.params.map((p) => p.name).join(' ')}`);
  }
  const out = {};
  gen.params.forEach((spec, i) => {
    const raw = argv[i];
    if (spec.type === 'bool') out[spec.name] = parseBool(raw);
    else {
      const n = Number(raw);
      if (String(raw).trim() === '' || !Number.isFinite(n) || (spec.type === 'int' && !Number.isInteger(n))) {
        throw new Error(`${spec.name} must be ${spec.type === 'int' ? 'an integer' : 'a number'}, got "${raw}"`);
      }
      out[spec.name] = n;
    }
  });
  return out;
}

export function generate(id, params) {
  const gen = getGenerator(id);
  if (!gen) throw new Error(`Unknown generator "${id}"`);
  const w = gen.run(params);
  const map = w.toString();
  // The Java printed 0 for NaN coordinates (Math.round(NaN) == 0), silently producing a
  // broken map. Fail loudly instead; this only happens for degenerate parameters.
  if (/NaN|Infinity|undefined/.test(map)) {
    throw new Error('These parameters produce invalid geometry (division by zero or similar). Check for zero values.');
  }
  return { map, warnings: w.warnings, brushCount: w.brushCount, kind: gen.kind ?? 'map' };
}
