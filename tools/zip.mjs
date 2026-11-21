// Minimal zip reader/writer (no dependencies).
// Reader: enough for the game jar. Writer: always forward-slash entry names,
// which Minecraft requires for data pack zips.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

export class ZipReader {
  constructor(file) {
    this.buf = fs.readFileSync(file);
    this.entries = new Map();
    const b = this.buf;
    let eocd = -1;
    for (let i = b.length - 22; i >= Math.max(0, b.length - 22 - 65535); i--) {
      if (b.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error(`Not a zip file: ${file}`);
    const count = b.readUInt16LE(eocd + 10);
    let p = b.readUInt32LE(eocd + 16);
    for (let n = 0; n < count; n++) {
      if (b.readUInt32LE(p) !== 0x02014b50) throw new Error('Corrupt zip central directory');
      const method = b.readUInt16LE(p + 10);
      const csize = b.readUInt32LE(p + 20);
      const nameLen = b.readUInt16LE(p + 28);
      const extraLen = b.readUInt16LE(p + 30);
      const commentLen = b.readUInt16LE(p + 32);
      const local = b.readUInt32LE(p + 42);
      const name = b.toString('utf8', p + 46, p + 46 + nameLen);
      this.entries.set(name, { method, csize, local });
      p += 46 + nameLen + extraLen + commentLen;
    }
  }
  has(name) { return this.entries.has(name); }
  list(prefix = '') {
    const out = [];
    for (const k of this.entries.keys()) if (k.startsWith(prefix) && !k.endsWith('/')) out.push(k);
    return out;
  }
  read(name) {
    const e = this.entries.get(name);
    if (!e) throw new Error(`Zip entry not found: ${name}`);
    const b = this.buf;
    const start = e.local + 30 + b.readUInt16LE(e.local + 26) + b.readUInt16LE(e.local + 28);
    const data = b.subarray(start, start + e.csize);
    return e.method === 0 ? Buffer.from(data) : zlib.inflateRawSync(data);
  }
  text(name) { return this.read(name).toString('utf8'); }
  json(name) { return JSON.parse(this.text(name)); }
}

function walk(dir, base = dir, out = []) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p, base, out);
    else out.push(path.relative(base, p).replace(/\\/g, '/'));
  }
  return out;
}

export function zipDir(dir, outFile) {
  const files = walk(dir).sort();
  const chunks = [];
  const central = [];
  let offset = 0;
  for (const rel of files) {
    const raw = fs.readFileSync(path.join(dir, rel));
    const comp = zlib.deflateRawSync(raw, { level: 9 });
    const name = Buffer.from(rel, 'utf8');
    const crc = zlib.crc32(raw) >>> 0;
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(20, 4);
    head.writeUInt16LE(0x0800, 6); // UTF-8 names
    head.writeUInt16LE(8, 8);
    head.writeUInt16LE(0, 10);
    head.writeUInt16LE(0x21, 12); // 1980-01-01, keeps builds reproducible
    head.writeUInt32LE(crc, 14);
    head.writeUInt32LE(comp.length, 18);
    head.writeUInt32LE(raw.length, 22);
    head.writeUInt16LE(name.length, 26);
    head.writeUInt16LE(0, 28);
    chunks.push(head, name, comp);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(20, 4);
    cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(0x0800, 8);
    cen.writeUInt16LE(8, 10);
    cen.writeUInt16LE(0, 12);
    cen.writeUInt16LE(0x21, 14);
    cen.writeUInt32LE(crc, 16);
    cen.writeUInt32LE(comp.length, 20);
    cen.writeUInt32LE(raw.length, 24);
    cen.writeUInt16LE(name.length, 28);
    cen.writeUInt32LE(offset, 42);
    central.push(cen, name);
    offset += head.length + name.length + comp.length;
  }
  const cenBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cenBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  fs.writeFileSync(outFile, Buffer.concat([...chunks, cenBuf, end]));
  return files.length;
}
