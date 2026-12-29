type Entry = {
  name: string;
  method: number;
  crc: number;
  packed: number;
  size: number;
  offset: number;
  flags: number;
};
import { assetName } from "./mesh-assets.ts";

const limit = 100 * 1024 * 1024;
function check(ok: unknown): asserts ok {
  if (!ok) throw Error("Повреждён или не поддерживается ZIP с моделью.");
}

const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
  return n;
});
function crc32(bytes: Uint8Array) {
  let n = 0xffffffff;
  for (const byte of bytes) n = (n >>> 8) ^ crcTable[(n ^ byte) & 255];
  return ~n >>> 0;
}

async function read(file: Blob, at: number, count: number) {
  check(at >= 0 && at + count <= file.size);
  return new DataView(await file.slice(at, at + count).arrayBuffer());
}
const short = (view: DataView, offset: number) => view.getUint16(offset, true);
const word = (view: DataView, offset: number) => view.getUint32(offset, true);
const decode = (view: DataView, offset: number, length: number) =>
  new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(view.buffer, offset, length));

// Never inflate the whole archive. A dishonest declared size must not
// increase allocation or permit silently truncated geometry.
async function extract(file: Blob, entry: Entry, end: number) {
  const { name, offset, method, size, packed, crc } = entry;
  const header = await read(file, offset, 30);
  check(word(header, 0) === 0x04034b50 && !(short(header, 6) & 1) && short(header, 8) === method);
  const length = short(header, 26);
  const start = offset + 30 + length + short(header, 28);
  check(start + packed <= end && length <= 1024);
  check(decode(await read(file, offset + 30, length), 0, length) === name);
  const blob = file.slice(start, start + packed);
  let data: Uint8Array<ArrayBuffer>;
  if (method === 0) {
    check(size === packed);
    data = new Uint8Array(await blob.arrayBuffer());
  } else {
    check(method === 8);
    data = new Uint8Array(size);
    const stream = blob.stream().pipeThrough(new DecompressionStream("deflate-raw"));
    let at = 0;
    for await (const chunk of stream) {
      check(at + chunk.length <= size);
      data.set(chunk, at);
      at += chunk.length;
    }
    check(at === size);
  }
  check(crc32(data) === crc);
  return new File([data], name.slice(name.lastIndexOf("/") + 1), {
    type: /\.png$/i.test(name) ? "image/png" : "text/plain",
  });
}

// Inspect the central directory first. If there is no OBJ, the existing
// slice loader still owns ordering, image filtering and decoding.
export async function unpackMesh(file: Blob) {
  check(file.size >= 22 && file.size <= limit);
  const length = Math.min(file.size, 65557);
  const tail = await read(file, file.size - length, length);
  let at = length - 22;
  while (at >= 0 && (word(tail, at) !== 0x06054b50 || at + 22 + short(tail, at + 20) !== length)) at--;
  check(at >= 0 && word(tail, at + 4) === 0);
  const count = short(tail, at + 10),
    start = word(tail, at + 16),
    size = word(tail, at + 12);
  check(
    count === short(tail, at + 8) &&
      count <= 4096 &&
      size <= 4 * 1024 * 1024 &&
      start + size === file.size - length + at,
  );
  const directory = await read(file, start, size);
  at = 0;
  const entries: Entry[] = [];
  for (let i = 0; i < count; i++) {
    check(at + 46 <= size && word(directory, at) === 0x02014b50);
    const n = short(directory, at + 28);
    const next = at + 46 + n + short(directory, at + 30) + short(directory, at + 32);
    check(next <= size);
    const name = decode(directory, at + 46, n);
    if (/\.(obj|mtl|png)$/i.test(name) && !name.includes("__MACOSX/")) {
      entries.push({
        name,
        method: short(directory, at + 10),
        crc: word(directory, at + 16),
        packed: word(directory, at + 20),
        size: word(directory, at + 24),
        offset: word(directory, at + 42),
        flags: short(directory, at + 8),
      });
    }
    at = next;
  }
  check(at === size);
  const models = entries.filter((e) => /\.obj$/i.test(e.name));
  if (!models.length) return null;
  if (
    models.length !== 1 ||
    entries.length > 18 ||
    entries.filter((e) => /\.mtl$/i.test(e.name)).length > 1
  )
    throw Error("Для импорта нужен ZIP с одним OBJ, одним MTL и до 16 PNG.");
  const names = new Set<string>();
  let bytes = 0;
  for (const entry of entries) {
    const key = assetName(entry.name);
    check(!(entry.flags & 1) && [0, 8].includes(entry.method) && !names.has(key));
    names.add(key);
    if ((bytes += entry.size) > limit) throw Error("Объём данных модели в ZIP превышает 100 МиБ.");
  }
  const files: File[] = [];
  for (const entry of entries) files.push(await extract(file, entry, start));
  return files;
}
