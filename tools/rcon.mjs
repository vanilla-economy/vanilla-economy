// Tiny RCON client for the local test server (127.0.0.1 only).
import net from 'node:net';

export class Rcon {
  constructor(port, password) { this.port = port; this.password = password; this.id = 1; this.pending = new Map(); this.buf = Buffer.alloc(0); }
  connect() {
    return new Promise((resolve, reject) => {
      this.sock = net.createConnection({ host: '127.0.0.1', port: this.port });
      this.sock.once('error', reject);
      this.sock.on('data', (d) => this.onData(d));
      this.sock.once('connect', async () => {
        try {
          const r = await this.send(3, this.password);
          if (r.id === -1) reject(new Error('RCON auth failed')); else resolve(this);
        } catch (e) { reject(e); }
      });
    });
  }
  onData(d) {
    this.buf = Buffer.concat([this.buf, d]);
    while (this.buf.length >= 4) {
      const len = this.buf.readInt32LE(0);
      if (this.buf.length < 4 + len) break;
      const id = this.buf.readInt32LE(4);
      const body = this.buf.toString('utf8', 12, 4 + len - 2);
      this.buf = this.buf.subarray(4 + len);
      // auth failure answers with id -1; resolve whichever request is waiting
      const key = this.pending.has(id) ? id : [...this.pending.keys()][0];
      const p = this.pending.get(key);
      if (p) { this.pending.delete(key); p({ id, body }); }
    }
  }
  send(type, payload) {
    return new Promise((resolve, reject) => {
      const id = this.id++;
      const body = Buffer.from(payload, 'utf8');
      const pkt = Buffer.alloc(14 + body.length);
      pkt.writeInt32LE(10 + body.length, 0);
      pkt.writeInt32LE(id, 4);
      pkt.writeInt32LE(type, 8);
      body.copy(pkt, 12);
      this.pending.set(id, resolve);
      this.sock.write(pkt, (e) => e && reject(e));
      setTimeout(() => { if (this.pending.delete(id)) reject(new Error(`RCON timeout: ${payload.slice(0, 80)}`)); }, 30000);
    });
  }
  async cmd(command) { return (await this.send(2, command)).body; }
  close() { this.sock?.destroy(); }
}
