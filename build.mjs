// Builds the data pack into dist/Vanilla-Economy (folder) and dist/Vanilla-Economy-<version>.zip.
//   node build.mjs
// Needs the reference data from `node tools/extract.mjs` (read from your Minecraft install).
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './tools/mc.mjs';
import { zipDir } from './tools/zip.mjs';
import { Pack } from './src/lib/pack.mjs';
import { buildCatalog } from './src/catalog/catalog.mjs';
import base, { finalize } from './src/modules/base.mjs';
import db from './src/modules/db.mjs';
import shop from './src/modules/shop.mjs';
import income from './src/modules/income.mjs';

export const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
export const DIST = path.join(ROOT, 'dist');
export const PACK_DIR = path.join(DIST, 'Vanilla-Economy');
export const ZIP_NAME = `Vanilla-Economy-${VERSION}.zip`;

export async function build({ quiet = false } = {}) {
  const log = quiet ? () => {} : console.log;
  const cat = buildCatalog();
  for (const w of cat.warnings) log(`warning: ${w}`);
  if (cat.errors.length) {
    for (const e of cat.errors) console.error(`catalog error: ${e}`);
    throw new Error(`${cat.errors.length} catalog error(s)`);
  }

  const stamp = `${VERSION}-${Date.now().toString(36)}`;
  const pack = new Pack({ version: VERSION, stamp, format: cat.van.version.pack_version.data_major });
  const consts = new Set();
  const ctx = {
    pack, cat, consts,
    F: (name, text) => pack.fn(name, text),
    K: (n) => { consts.add(n); return `#${n} ve.c`; },
    finalizers: [],
  };
  for (const m of [base, db, shop, income]) m(ctx);
  const { missing } = finalize(ctx);
  if (missing.length) {
    for (const m of missing) console.error(`missing function: ${m}`);
    throw new Error(`${missing.length} unresolved function reference(s)`);
  }

  // Realms only runs worlds whose data packs add no registry content: any dialog, worldgen,
  // variant, etc. marks the world as "experimental settings". Allow only functions.
  const ALLOWED = [/^pack\.mcmeta$/, /^data\/[a-z0-9_.-]+\/function\/.+\.mcfunction$/, /^data\/minecraft\/tags\/function\/[a-z0-9_]+\.json$/];
  for (const file of pack.files.keys()) {
    if (!ALLOWED.some((re) => re.test(file))) throw new Error(`"${file}" would mark worlds as experimental and break Realms; only functions and function tags are allowed`);
  }

  const stats = pack.write(PACK_DIR);
  for (const f of fs.readdirSync(DIST)) if (/^Vanilla-Economy-.*\.zip$/.test(f)) fs.rmSync(path.join(DIST, f));
  const zipFile = path.join(DIST, ZIP_NAME);
  const n = zipDir(PACK_DIR, zipFile);
  fs.writeFileSync(path.join(DIST, 'build.json'), JSON.stringify({ stamp, version: VERSION, zip: ZIP_NAME, items: cat.items.length }, null, 2));
  log(`Built Vanilla Economy ${VERSION}: ${stats.functions} functions, ${cat.items.length} shop items, ${pack.objectives.length} objectives -> dist/${ZIP_NAME} (${n} files)`);
  return { pack, cat, stamp, zipFile, ctx };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(ROOT, 'build.mjs')) {
  build().catch((e) => { console.error(`BUILD FAILED: ${e.message}`); process.exit(1); });
}
