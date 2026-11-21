// Pulls authoritative reference data out of the installed game:
//  - Mojang's data generator reports (commands.json, items.json, registries.json)
//  - vanilla recipes, item tags, advancements, language file and item model info
// Output goes to cache/<version>/ and is reused by the build.
import fs from 'node:fs';
import path from 'node:path';
import { CACHE, MC_VERSION, clientJar, runJavaSync } from './mc.mjs';
import { ZipReader } from './zip.mjs';

const OUT = path.join(CACHE, MC_VERSION);
const force = process.argv.includes('--force');

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data));
}

// --- 1. data generator reports -------------------------------------------
const reports = path.join(OUT, 'generated', 'reports');
if (force || !fs.existsSync(path.join(reports, 'commands.json'))) {
  console.log('Running the data generator (reports)...');
  const r = runJavaSync('net.minecraft.data.Main', ['--reports', '--output', path.join(OUT, 'generated')], { cwd: OUT.length ? (fs.mkdirSync(OUT, { recursive: true }), OUT) : CACHE });
  if (r.status !== 0 || !fs.existsSync(path.join(reports, 'commands.json'))) {
    console.error(r.stdout?.slice(-4000));
    console.error(r.stderr?.slice(-4000));
    throw new Error('Data generator failed');
  }
}
console.log('Reports:', fs.readdirSync(reports).join(', '));

// --- 2. vanilla data from the jar ----------------------------------------
const jar = new ZipReader(clientJar());
const bundle = (prefix) => {
  const out = {};
  for (const name of jar.list(prefix)) {
    if (!name.endsWith('.json')) continue;
    out[name.slice(prefix.length, -5)] = jar.json(name);
  }
  return out;
};

writeJson(path.join(OUT, 'version.json'), jar.json('version.json'));
writeJson(path.join(OUT, 'lang.json'), jar.json('assets/minecraft/lang/en_us.json'));
writeJson(path.join(OUT, 'recipes.json'), bundle('data/minecraft/recipe/'));
writeJson(path.join(OUT, 'item_tags.json'), bundle('data/minecraft/tags/item/'));
writeJson(path.join(OUT, 'block_tags.json'), bundle('data/minecraft/tags/block/'));
writeJson(path.join(OUT, 'entity_tags.json'), bundle('data/minecraft/tags/entity_type/'));
writeJson(path.join(OUT, 'advancements.json'), bundle('data/minecraft/advancement/'));
writeJson(path.join(OUT, 'item_defs.json'), bundle('assets/minecraft/items/'));
writeJson(path.join(OUT, 'models.json'), bundle('assets/minecraft/models/'));
writeJson(path.join(OUT, 'atlases.json'), bundle('assets/minecraft/atlases/'));
writeJson(path.join(OUT, 'dialogs.json'), bundle('data/minecraft/dialog/'));
writeJson(path.join(OUT, 'predicates.json'), bundle('data/minecraft/predicate/'));
writeJson(path.join(OUT, 'enchantments.json'), bundle('data/minecraft/enchantment/'));
writeJson(path.join(OUT, 'textures.json'), jar.list('assets/minecraft/textures/')
  .filter((n) => n.endsWith('.png')).map((n) => n.slice('assets/minecraft/textures/'.length, -4)));
// A few vanilla loot tables, kept as format references for 26.3.
const lootRefs = {};
for (const n of ['blocks/diamond_ore', 'entities/zombie', 'gameplay/fishing']) {
  const f = `data/minecraft/loot_table/${n}.json`;
  if (jar.has(f)) lootRefs[n] = jar.json(f);
}
writeJson(path.join(OUT, 'loot_refs.json'), lootRefs);

const v = jar.json('version.json');
console.log(`Extracted Minecraft ${v.id}: data pack format ${v.pack_version.data_major}.${v.pack_version.data_minor}`);
