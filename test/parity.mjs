// Runs the ORIGINAL Java generators and this JS port with identical arguments and
// requires byte-identical stdout (and the same warnings). Needs a JDK.
//
//   node test/parity.mjs <dir-containing-the-original-.java-files> [cases-per-generator] [id,id,...]
//
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const srcDir = process.argv[2];
const perGen = Number(process.argv[3] ?? 200);
const only = process.argv[4] ? process.argv[4].split(',') : null;
if (!srcDir) { console.error('usage: node test/parity.mjs <java-src-dir> [n]'); process.exit(1); }

// HotSpot's Math.sin/cos are intrinsics that can differ from StrictMath (fdlibm) by 1 ulp,
// so the original's output can vary by JVM/CPU whenever a coordinate lands exactly on a .5
// rounding tie. JS engines use fdlibm, so compare against a StrictMath build of the Java.
const work = mkdtempSync(join(tmpdir(), 'urt-java-'));
const patched = join(work, 'src');
const bin = join(work, 'bin');
mkdirSync(bin);
cpSync(srcDir, patched, { recursive: true });
const patchDir = (d) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const f = join(d, e.name);
    if (e.isDirectory()) patchDir(f);
    else if (f.endsWith('.java')) {
      writeFileSync(f, readFileSync(f, 'utf8').replace(/\bMath\.(sin|cos|asin|acos|atan2?|sqrt)\(/g, 'StrictMath.$1('));
    }
  }
};
patchDir(patched);
const javaFiles = readdirSync(patched).filter((f) => f.endsWith('.java')).map((f) => join(patched, f));
execFileSync('javac', ['-nowarn', '-d', bin, '-sourcepath', patched, ...javaFiles], { stdio: 'pipe' });

// Deterministic PRNG so failures are reproducible.
let seed = 12345;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const ri = (a, b) => a + Math.floor(rand() * (b - a + 1));
const rb = () => rand() < 0.5;
const rf = (a, b) => Math.round((a + rand() * (b - a)) * 100) / 100;

const helpers = { rand, ri, rb, rf };
const here = dirname(fileURLToPath(import.meta.url));
// Load generators straight from src/generators/*.js (independent of the registry in src/index.js).
const genDir = join(here, '..', 'src', 'generators');
const generators = [];
for (const f of readdirSync(genDir).filter((f) => f.endsWith('.js')).sort()) {
  generators.push((await import(join(genDir, f))).default);
}

let pass = 0, fail = 0, bothRejected = 0;
const failures = [];
const summary = [];
for (const g of generators) {
  if (only && !only.includes(g.id)) continue;
  const fuzz = (await import(join(here, 'fuzz', `${g.id}.mjs`))).default;
  let gp = 0, gf = 0, gr = 0;
  for (let n = 0; n < perGen; n++) {
    const args = fuzz(helpers).map(String);
    const java = spawnSync('java', ['-cp', bin, g.javaClass, ...args], { encoding: 'utf8', timeout: 20000 });
    let js;
    try {
      const parsed = {};
      g.params.forEach((spec, i) => { parsed[spec.name] = spec.type === 'bool' ? args[i] === 'true' : Number(args[i]); });
      const w = g.run(parsed);
      js = { map: w.toString(), warnings: w.warnings };
    } catch (e) { js = { error: e.message }; }

    const javaFailed = java.status !== 0;
    if (javaFailed && js.error) { gr++; continue; }   // e.g. non-converging loop: Java watchdog / bad args vs JS error
    const javaWarn = java.stderr.split('\n').filter((l) => l && !l.includes('JAVA_OPTIONS') && !l.includes('JAVA_TOOL_OPTIONS'));
    const jsWarn = js.warnings?.join('\n').split('\n').filter(Boolean);
    if (!javaFailed && !js.error && java.stdout === js.map && javaWarn.join('\n') === jsWarn.join('\n')) gp++;
    else {
      gf++;
      failures.push({ gen: g.id, args: args.join(' '), javaStatus: java.status, jsError: js.error,
        sameStdout: java.stdout === js.map });
    }
  }
  pass += gp; fail += gf; bothRejected += gr;
  console.log(`${g.id.padEnd(22)} identical ${gp}  mismatched ${gf}  rejected-by-both ${gr}`);
}
console.log(`\nTOTAL identical: ${pass}   mismatched: ${fail}   rejected by both: ${bothRejected}`);
for (const f of failures.slice(0, 10)) console.log(f);
process.exit(fail ? 1 : 0);
