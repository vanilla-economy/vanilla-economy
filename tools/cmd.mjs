// Prints the real syntax tree of a command from the game's own commands.json.
// Usage: node tools/cmd.mjs item [maxDepth]
import fs from 'node:fs';
import path from 'node:path';
import { CACHE, MC_VERSION } from './mc.mjs';

const tree = JSON.parse(fs.readFileSync(path.join(CACHE, MC_VERSION, 'generated', 'reports', 'commands.json'), 'utf8'));
const [name, depthArg] = process.argv.slice(2);
if (!name) {
  console.log(Object.keys(tree.children).sort().join(' '));
  process.exit(0);
}
const maxDepth = Number(depthArg || 12);
const lines = [];
function label(k, n) {
  if (n.type === 'literal') return k;
  const p = n.properties ? JSON.stringify(n.properties) : '';
  return `<${k}:${(n.parser || '').replace('minecraft:', '').replace('brigadier:', '')}${p}>`;
}
function walk(node, prefix, depth) {
  const kids = node.children || {};
  if (node.executable) lines.push(prefix);
  if (node.redirect) { lines.push(`${prefix} -> ${node.redirect.join(' ')}`); return; }
  if (depth >= maxDepth) { if (Object.keys(kids).length) lines.push(`${prefix} ...`); return; }
  for (const [k, n] of Object.entries(kids)) walk(n, `${prefix} ${label(k, n)}`, depth + 1);
}
const root = tree.children[name];
if (!root) { console.error(`No such command: ${name}`); process.exit(1); }
walk(root, name, 0);
console.log(lines.join('\n'));
