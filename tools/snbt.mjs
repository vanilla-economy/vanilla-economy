// JS value -> SNBT text, as accepted by commands (dialogs, storage, components).
// Strings may contain $(macro) placeholders; use raw() to splice text unquoted
// (a whole compound such as $(name), or a typed number such as 1b / 0.5f).
export class Raw {
  constructor(text) { this.text = text; }
  toString() { return this.text; }
}
export const raw = (text) => new Raw(String(text));
export const byte = (n) => raw(`${n}b`);
export const float = (n) => raw(`${n}f`);
export const double = (n) => raw(`${n}d`);

const BARE_KEY = /^[A-Za-z0-9_.+-]+$/;

export function quote(s) {
  return `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n')}"`;
}

export function snbt(v) {
  if (v instanceof Raw) return v.text;
  if (v === null || v === undefined) throw new Error('snbt: null/undefined value');
  if (typeof v === 'string') return quote(v);
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new Error(`snbt: bad number ${v}`);
    return Number.isInteger(v) ? String(v) : `${v}f`;
  }
  if (Array.isArray(v)) return `[${v.map(snbt).join(',')}]`;
  if (typeof v === 'object') {
    const parts = [];
    for (const [k, val] of Object.entries(v)) {
      if (val === undefined) continue;
      parts.push(`${BARE_KEY.test(k) ? k : quote(k)}:${snbt(val)}`);
    }
    return `{${parts.join(',')}}`;
  }
  throw new Error(`snbt: unsupported value ${typeof v}`);
}
