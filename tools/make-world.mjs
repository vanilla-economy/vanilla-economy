// Generates a fresh survival world with the pack pre-installed and copies it
// into the singleplayer saves folder.   node tools/make-world.mjs ["World name"]
import fs from 'node:fs';
import path from 'node:path';
import { CACHE, ROOT, mcDir, spawnJava } from './mc.mjs';

const name = process.argv[2] || 'Vanilla Economy Test';
const ZIP = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist', 'build.json'), 'utf8')).zip;
const dir = path.join(CACHE, 'worldgen');
const dest = path.join(mcDir(), 'saves', name);
if (fs.existsSync(dest)) { console.error(`A world named "${name}" already exists - nothing was changed.`); process.exit(1); }

fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(path.join(dir, 'world', 'datapacks'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'dist', ZIP), path.join(dir, 'world', 'datapacks', ZIP));
fs.writeFileSync(path.join(dir, 'eula.txt'), 'eula=true\n');
fs.writeFileSync(path.join(dir, 'server.properties'), [
  'server-ip=127.0.0.1', 'server-port=25593', 'online-mode=false', 'level-name=world',
  'gamemode=survival', 'difficulty=normal', 'enable-rcon=false', 'enable-query=false', 'enable-status=false',
  'max-players=1', 'view-distance=4', 'simulation-distance=4',
].join('\n') + '\n');

const child = spawnJava('net.minecraft.server.Main', ['--nogui'], { cwd: dir, jvm: ['-Xmx2G'] });
let out = '';
let stopping = false;
const onData = (d) => {
  out += d.toString();
  if (!stopping && /Done \(/.test(out)) { stopping = true; child.stdin.write('datapack list\n'); setTimeout(() => child.stdin.write('stop\n'), 2500); }
};
child.stdout.on('data', onData);
child.stderr.on('data', onData);
child.on('exit', () => {
  const packLine = (out.match(/There are \d+ data pack\(s\) enabled:.*/) || [''])[0];
  const errors = out.split(/\r?\n/).filter((l) => /\/ERROR\]|Failed to load/.test(l));
  if (!stopping || !packLine.includes(ZIP) || errors.length) {
    console.error('World generation did not finish cleanly:');
    console.error(packLine || '(pack list missing)');
    console.error(errors.slice(0, 10).join('\n') || out.slice(-1500));
    process.exit(1);
  }
  fs.cpSync(path.join(dir, 'world'), dest, { recursive: true });
  console.log(packLine);
  console.log(`Created world "${name}" at ${dest}`);
});
