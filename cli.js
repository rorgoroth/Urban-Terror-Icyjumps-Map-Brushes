#!/usr/bin/env node
// Usage: node cli.js <generator> <args...>   (same positional args as the old Java programs)
//        node cli.js --list
//        node cli.js <generator> --help
import { generators, getGenerator, parseArgs, generate } from './src/index.js';

const [, , name, ...rest] = process.argv;

const describe = (g) =>
  `${g.id} - ${g.description}\n  args: ${g.params.map((p) => `${p.name}:${p.type}`).join(' ')}\n` +
  `  example: node cli.js ${g.id} ${g.params.map((p) => p.default).join(' ')}`;

if (!name || name === '--list' || name === '--help') {
  console.error('Available generators:\n');
  for (const g of generators) console.error(describe(g) + '\n');
  process.exit(name ? 0 : 1);
}
const gen = getGenerator(name);
if (!gen) {
  console.error(`Unknown generator "${name}". Try: node cli.js --list`);
  process.exit(1);
}
if (rest[0] === '--help') {
  console.error(describe(gen));
  process.exit(0);
}
try {
  const { map, warnings } = generate(gen.id, parseArgs(gen, rest));
  process.stdout.write(map);
  for (const w of warnings) console.error(w);
} catch (e) {
  console.error(`Error: ${e.message}`);
  process.exit(2);
}
