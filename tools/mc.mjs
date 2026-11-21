// Locates the local Minecraft install (jar, libraries, Java runtime) and runs
// Mojang's own main classes from it. Nothing is downloaded.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CACHE = path.join(ROOT, 'cache');
export const MC_VERSION = process.env.MC_VERSION || '26.3';

const fwd = (p) => p.replace(/\\/g, '/');

export function mcDir() {
  const d = process.env.MC_DIR || path.join(process.env.APPDATA || '', '.minecraft');
  if (!fs.existsSync(d)) throw new Error(`Minecraft folder not found: ${d} (set MC_DIR)`);
  return d;
}

export function versionJson() {
  const f = path.join(mcDir(), 'versions', MC_VERSION, `${MC_VERSION}.json`);
  if (!fs.existsSync(f)) throw new Error(`Version ${MC_VERSION} is not installed (${f})`);
  return JSON.parse(fs.readFileSync(f, 'utf8'));
}

export function clientJar() {
  const f = path.join(mcDir(), 'versions', MC_VERSION, `${MC_VERSION}.jar`);
  if (!fs.existsSync(f)) throw new Error(`Game jar not found: ${f}`);
  return f;
}

function ruleAllows(rules) {
  if (!rules) return true;
  let allowed = false;
  for (const r of rules) {
    const osOk = !r.os || !r.os.name || r.os.name === 'windows';
    if (osOk) allowed = r.action === 'allow';
  }
  return allowed;
}

export function classpath() {
  const base = path.join(mcDir(), 'libraries');
  const out = [];
  for (const lib of versionJson().libraries) {
    if (!ruleAllows(lib.rules)) continue;
    const a = lib.downloads && lib.downloads.artifact;
    if (!a) continue;
    const p = path.join(base, a.path);
    if (fs.existsSync(p)) out.push(p);
  }
  out.push(clientJar());
  return out;
}

export function javaExe() {
  if (process.env.MC_JAVA) return process.env.MC_JAVA;
  const comp = (versionJson().javaVersion || {}).component || 'java-runtime-epsilon';
  const tail = path.join(comp, 'windows-x64', comp, 'bin', 'java.exe');
  const roots = [
    path.join(process.env.LOCALAPPDATA || '', 'Packages', 'Microsoft.4297127D64EC6_8wekyb3d8bbwe', 'LocalCache', 'Local', 'runtime'),
    path.join(mcDir(), 'runtime'),
    'C:/Program Files (x86)/Minecraft Launcher/runtime',
    'C:/Program Files/Minecraft Launcher/runtime',
  ];
  for (const r of roots) {
    const p = path.join(r, tail);
    if (fs.existsSync(p)) return p;
  }
  throw new Error(`Java runtime "${comp}" not found. Launch Minecraft ${MC_VERSION} once, or set MC_JAVA.`);
}

// Java @argfile holding the classpath (keeps the command line short).
export function argFile() {
  fs.mkdirSync(CACHE, { recursive: true });
  const f = path.join(CACHE, 'classpath.args');
  fs.writeFileSync(f, `-cp "${classpath().map(fwd).join(';')}"\n`);
  return f;
}

export function javaArgs(mainClass, args = [], jvm = []) {
  return [...jvm, `@${fwd(argFile())}`, mainClass, ...args];
}

export function runJavaSync(mainClass, args = [], opts = {}) {
  return spawnSync(javaExe(), javaArgs(mainClass, args, opts.jvm), {
    cwd: opts.cwd || CACHE, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024,
  });
}

export function spawnJava(mainClass, args = [], opts = {}) {
  return spawn(javaExe(), javaArgs(mainClass, args, opts.jvm), {
    cwd: opts.cwd || CACHE, stdio: ['pipe', 'pipe', 'pipe'],
  });
}
