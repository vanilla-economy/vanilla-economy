// Prints the catalog for review: node tools/catalog-report.mjs [sub-key-filter]
import { buildCatalog } from '../src/catalog/catalog.mjs';

const cat = buildCatalog();
const filter = process.argv[2];
if (!filter) {
  console.log(`items: ${cat.items.length}, sub-categories: ${cat.subs.length}, pages: ${cat.subs.reduce((n, s) => n + s.pages.length, 0)}`);
  console.log(`with icon: ${cat.items.filter((i) => i.icon).length}, locked behind a key: ${cat.items.filter((i) => i.key).length}`);
  for (const c of cat.cats) console.log(`${c.name}: ${c.subs.map((s) => `${s.name} (${s.items.length})`).join(', ')}`);
} else {
  for (const s of cat.subs.filter((x) => x.key.includes(filter))) {
    console.log(`== ${s.key} "${s.name}" (${s.items.length})`);
    console.log(s.items.map((i) => `${i.sid || i.id}:${i.buy}${i.key ? `[${cat.keys[i.key].id}]` : ''}`).join('  '));
  }
}
if (cat.warnings.length) console.log(`\nWARNINGS (${cat.warnings.length}):\n  ${cat.warnings.slice(0, 40).join('\n  ')}`);
if (cat.errors.length) { console.log(`\nERRORS (${cat.errors.length}):\n  ${cat.errors.slice(0, 80).join('\n  ')}`); process.exitCode = 1; }
