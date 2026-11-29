// Descomprimir el archivo generado para verificar la estructura real.
import { readFileSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";

const buf = gunzipSync(readFileSync(".vercel-src.tgz"));
const out = ".archive-check";
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

function entries(tar) {
  const list = [];
  let off = 0;
  while (off + 512 <= tar.length) {
    const h = tar.subarray(off, off + 512);
    if (h.every((b) => b === 0)) break;
    const name = h.subarray(0, 100).toString().replace(/\0.*$/, "");
    const size = parseInt(h.subarray(124, 136).toString().replace(/\0.*$/, "").trim(), 8) || 0;
    const type = h.subarray(156, 157).toString() || "0";
    list.push({ name, size, type, data: tar.subarray(off + 512, off + 512 + size) });
    off += 512 + Math.ceil(size / 512) * 512;
  }
  return list;
}

const outer = entries(buf);
console.log("outer:", outer.map((e) => `${e.name} (${e.type}, ${e.size})`));
const inner = outer[0];
writeFileSync(join(out, "inner.tar.gz"), inner.data);
try {
  const tree = entries(gunzipSync(inner.data));
  console.log("inner first 8:", tree.slice(0, 8).map((e) => e.name), "total", tree.length);
} catch (e) {
  console.log("inner no es gzip:", e.message);
}
