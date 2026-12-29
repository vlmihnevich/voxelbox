// STORE is appropriate for PNG input. Keep the encoded images as immutable
// blobs rather than duplicating all image bytes in the JS heap. With a file
// stream, only one encoded frame and the small central directory stay live.
// Format: https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT §4.3.
const max32 = 0xffffffff;
const table = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let n = i;
  for (let j = 0; j < 8; j++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
  table[i] = n;
}
function crc32(bytes: Uint8Array) {
  let n = max32;
  for (let i = 0; i < bytes.length; i++) n = table[(bytes[i] ^ n) & 255] ^ (n >>> 8);
  return ~n >>> 0;
}
function record(size: number, signature: number) {
  const bytes = new Uint8Array(size);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, signature, true);
  return {
    bytes,
    short: (offset: number, n: number) => view.setUint16(offset, n, true),
    word: (offset: number, n: number) => view.setUint32(offset, n, true),
    long: (offset: number, n: number) => view.setBigUint64(offset, BigInt(n), true),
  };
}

type ArchivePart = Blob | Uint8Array<ArrayBuffer>;
export type ArchiveStream = {
  write(part: ArchivePart): Promise<void>;
  close(): Promise<void>;
  abort(): Promise<void>;
};
export function imageArchive(stream?: ArchiveStream | null) {
  const parts: ArchivePart[] = [],
    entries: Uint8Array<ArrayBuffer>[] = [];
  let bytes = 0,
    complete = false;
  async function append(part: ArchivePart) {
    if (stream) await stream.write(part);
    else parts.push(part);
    bytes += part instanceof Uint8Array ? part.byteLength : part.size;
  }
  return {
    async add(frame: number, image: Blob) {
      if (complete || !Number.isInteger(frame) || frame < 0 || frame > 9999 || image.size >= max32)
        throw Error("Невозможно записать кадр в ZIP.");
      const label = new TextEncoder().encode("frame-" + String(frame).padStart(4, "0") + ".png");
      const offset = bytes,
        large = offset >= max32;
      const checksum = crc32(new Uint8Array(await image.arrayBuffer()));
      const file = record(30 + label.length, 0x04034b50);
      file.short(4, large ? 45 : 20);
      file.short(12, 33);
      file.word(14, checksum);
      file.word(18, image.size);
      file.word(22, image.size);
      file.short(26, label.length);
      file.bytes.set(label, 30);
      const extra = large ? 12 : 0;
      const item = record(46 + label.length + extra, 0x02014b50);
      item.short(4, large ? 45 : 20);
      item.bytes.set(file.bytes.subarray(4, 30), 6);
      item.short(30, extra);
      item.word(42, large ? max32 : offset);
      item.bytes.set(label, 46);
      if (large) {
        const start = 46 + label.length;
        item.short(start, 1);
        item.short(start + 2, 8);
        item.long(start + 4, offset);
      }
      entries.push(item.bytes);
      await append(file.bytes);
      await append(image);
    },
    async finish() {
      if (complete || !entries.length) throw Error("Нет кадров для выгрузки.");
      const start = bytes;
      await append(new Blob(entries));
      const size = bytes - start;
      if (start >= max32) {
        const at = bytes;
        const end = record(56, 0x06064b50);
        end.long(4, 44);
        end.short(12, 45);
        end.short(14, 45);
        end.long(24, entries.length);
        end.long(32, entries.length);
        end.long(40, size);
        end.long(48, start);
        await append(end.bytes);
        const locator = record(20, 0x07064b50);
        locator.long(8, at);
        locator.word(16, 1);
        await append(locator.bytes);
      }
      const end = record(22, 0x06054b50);
      end.short(8, entries.length);
      end.short(10, entries.length);
      end.word(12, size);
      end.word(16, Math.min(start, max32));
      await append(end.bytes);
      if (stream) await stream.close();
      complete = true;
      return stream ? null : new Blob(parts, { type: "application/zip" });
    },
    async abort() {
      parts.length = 0;
      if (stream && !complete) await stream.abort();
      complete = true;
    },
  };
}
