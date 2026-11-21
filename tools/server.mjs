// Local headless test server, run from the installed game jar.
//   node tools/server.mjs up               start it in the background (if not running)
//   node tools/server.mjs down             stop it
//   node tools/server.mjs full [packDir]   stop, install the pack, start, report load errors
//   node tools/server.mjs sync [packDir]   install the pack and /reload (functions only)
//   node tools/server.mjs cmd <command>    run one console command (or commands from stdin)
//   node tools/server.mjs log [n]          tail the server log
// Bound to 127.0.0.1. eula=true is written only inside cache/server (approved by the owner).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { CACHE, ROOT, javaExe, javaArgs } from './mc.mjs';
import { Rcon } from './rcon.mjs';

export const SERVER_DIR = path.join(CACHE, 'server');
const PORT = 25591;
const RCON_PORT = 25592;
const PW_FILE = path.join(SERVER_DIR, 'rcon.secret');
const LOG = path.join(SERVER_DIR, 'logs', 'latest.log');
const CONSOLE = path.join(SERVER_DIR, 'console.log');
export const DEFAULT_PACK = path.join(ROOT, 'dist', 'Vanilla-Economy');

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function prepare() {
  fs.mkdirSync(SERVER_DIR, { recursive: true });
  if (!fs.existsSync(PW_FILE)) fs.writeFileSync(PW_FILE, crypto.randomBytes(18).toString('hex'));
  const pw = fs.readFileSync(PW_FILE, 'utf8').trim();
  fs.writeFileSync(path.join(SERVER_DIR, 'eula.txt'), 'eula=true\n');
  fs.writeFileSync(path.join(SERVER_DIR, 'server.properties'), [
    'server-ip=127.0.0.1', `server-port=${PORT}`, 'online-mode=false', 'enforce-secure-profile=false',
    'level-name=world', 'level-type=minecraft\\:flat', 'generate-structures=false', 'spawn-protection=0',
    'max-players=2', 'view-distance=2', 'simulation-distance=2', 'pause-when-empty-seconds=-1',
    'enable-rcon=true', `rcon.port=${RCON_PORT}`, `rcon.password=${pw}`, 'broadcast-rcon-to-ops=false',
    'enable-query=false', 'enable-status=false', 'motd=economy test', 'sync-chunk-writes=false',
    'function-permission-level=2', 'difficulty=peaceful', 'gamemode=survival',
  ].join('\n') + '\n');
  return pw;
}

export async function connect() {
  const pw = fs.readFileSync(PW_FILE, 'utf8').trim();
  return new Rcon(RCON_PORT, pw).connect();
}

export async function isUp() {
  try { const r = await connect(); r.close(); return true; } catch { return false; }
}

export function installPack(packDir = DEFAULT_PACK, name = 'vanilla-economy') {
  const dest = path.join(SERVER_DIR, 'world', 'datapacks', name);
  fs.rmSync(dest, { recursive: true, force: true });
  fs.cpSync(packDir, dest, { recursive: true });
  return dest;
}

export function logText() { return fs.existsSync(LOG) ? fs.readFileSync(LOG, 'utf8') : ''; }
const consoleText = () => (fs.existsSync(CONSOLE) ? fs.readFileSync(CONSOLE, 'utf8') : '');

// Lines in the log that mean a pack resource failed to load.
const BAD = /(Failed to load function|Couldn't (load|parse)|Failed to (parse|load|reload)|Parsing error|Unknown or invalid|Invalid (path|JSON)|Errors in registry|Failed to read|Registry loading errors|Missing data pack|Exception|\/ERROR\])/;
const NOISE = /rcon|RCON|No key layers in MapLike/;
export function loadErrors(text) {
  return text.split(/\r?\n/).filter((l) => BAD.test(l) && !NOISE.test(l));
}

// Starts the server detached and waits until RCON answers.
export async function up() {
  if (await isUp()) return true;
  prepare();
  fs.mkdirSync(path.join(SERVER_DIR, 'logs'), { recursive: true });
  const out = fs.openSync(CONSOLE, 'w');
  const child = spawn(javaExe(), javaArgs('net.minecraft.server.Main', ['--nogui'], ['-Xmx2G']), {
    cwd: SERVER_DIR, detached: true, stdio: ['ignore', out, out], windowsHide: true,
  });
  child.unref();
  for (let i = 0; i < 240; i++) {
    await sleep(500);
    if (await isUp()) return true;
    if (/Failed to load datapacks|You need to agree to the EULA|Failed to start the minecraft server|Exception in thread "main"/.test(consoleText())) return false;
  }
  return false;
}

export async function down() {
  if (!(await isUp())) return;
  const r = await connect();
  try { await r.cmd('stop'); } catch { /* the connection drops while stopping */ }
  r.close();
  for (let i = 0; i < 120; i++) { await sleep(500); if (!(await isUp())) break; }
  await sleep(1500);
}

// Full cycle: stop, install the pack, start, report every load error.
// Needed whenever registry content (dialogs, advancements, ...) changes.
export async function full(packDir = DEFAULT_PACK) {
  await down();
  prepare();
  installPack(packDir);
  const ok = await up();
  const con = consoleText();
  return { ok, errors: loadErrors(con), console: con };
}

// Fast path: copy the pack and /reload. Registry content is NOT reloaded.
export async function sync(packDir = DEFAULT_PACK, stamp = null) {
  const before = logText().length;
  installPack(packDir);
  const r = await connect();
  try {
    await r.cmd('reload');
    let ok = false;
    for (let i = 0; i < 80; i++) {
      await sleep(250);
      const fresh = logText().slice(before);
      if (/Failed to reload|Failed to load datapacks/i.test(fresh)) break;
      if (!stamp) { if (i > 8) { ok = true; break; } continue; }
      const got = await r.cmd('data get storage vanilla_economy:state build');
      if (got.includes(stamp)) { ok = true; break; }
    }
    return { ok, errors: loadErrors(logText().slice(before)) };
  } finally { r.close(); }
}

function report(res, okText, badText) {
  console.log(res.ok ? okText : badText);
  if (res.errors.length) console.log(`${res.errors.length} error line(s):\n${res.errors.slice(0, 60).join('\n')}`);
  else console.log('No load errors in the log.');
  if (!res.ok || res.errors.length) process.exitCode = 1;
}

async function main() {
  const [sub, ...rest] = process.argv.slice(2);
  if (sub === 'up') {
    console.log((await up()) ? 'Server is up.' : 'Server failed to start (see cache/server/console.log).');
  } else if (sub === 'down') {
    await down();
    console.log('Server stopped.');
  } else if (sub === 'full') {
    report(await full(rest[0] ? path.resolve(rest[0]) : DEFAULT_PACK), 'Server started with the pack.', 'Server did NOT start.');
  } else if (sub === 'sync') {
    report(await sync(rest[0] ? path.resolve(rest[0]) : DEFAULT_PACK, rest[1] || null), 'Reload finished.', 'Reload did NOT finish cleanly.');
  } else if (sub === 'cmd') {
    const r = await connect();
    const list = rest.length ? [rest.join(' ')] : fs.readFileSync(0, 'utf8').split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'));
    for (const c of list) console.log(`> ${c}\n${await r.cmd(c)}`);
    r.close();
  } else if (sub === 'log') {
    console.log(logText().split(/\r?\n/).slice(-Number(rest[0] || 40)).join('\n'));
  } else {
    console.log('usage: server.mjs up|down|full [packDir]|sync [packDir] [stamp]|cmd [command]|log [n]');
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
