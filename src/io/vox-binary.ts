import type { VoxDictionary } from "../model/materials.ts";
import type { VoxelVolume } from "../model/volume.ts";

type Field = number | string | Uint8Array | Record<string, string | number> | readonly Field[];
type Part = number | Uint8Array;
type Chunk = { tag: string; length: number } & ({ volume: VoxelVolume } | { parts: Part[] });

// VOX integers are signed little-endian. A reader cannot escape its payload.
const text = new TextDecoder("utf-8", { fatal: true });
const encoder = new TextEncoder();
export function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error("VOX. " + reason);
}

export class Reader {
  readonly data: Uint8Array;
  readonly view: DataView;
  at: number;
  constructor(data: Uint8Array) {
    this.data = data;
    this.view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    this.at = 0;
  }
  get left() {
    return this.data.length - this.at;
  }
  int() {
    check(this.left >= 4, "Оборвано целое число.");
    this.at += 4;
    return this.view.getInt32(this.at - 4, true);
  }
  count(itemSize: number, label: string) {
    const n = this.int();
    check(n >= 0 && n <= Math.floor(this.left / itemSize), "Некорректный размер " + label + ".");
    return n;
  }
  take(n: number) {
    check(n >= 0 && n <= this.left, "Блок выходит за границы контейнера.");
    this.at += n;
    return this.data.subarray(this.at - n, this.at);
  }
  tag() {
    return String.fromCharCode(...this.take(4));
  }
  string() {
    const bytes = this.take(this.int());
    try {
      return text.decode(bytes);
    } catch {
      throw new Error("VOX. Повреждена строка UTF-8.");
    }
  }
  dict() {
    const result: VoxDictionary = {};
    Reflect.setPrototypeOf(result, null);
    const n = this.count(8, "словаря");
    for (let i = 0; i < n; i++) {
      const key = this.string();
      check(!Object.hasOwn(result, key), "Повтор поля в словаре.");
      result[key] = this.string();
    }
    return result;
  }
  done(id: string) {
    check(!this.left, "Лишние данные в " + id + ".");
  }
}

function* children(reader: Reader, depth = 0): Generator<[string, Reader, number], void, void> {
  check(depth < 128, "Слишком глубокая вложенность блоков.");
  while (reader.left) {
    const id = reader.tag(),
      length = reader.int(),
      sub = reader.int();
    const payload = new Reader(reader.take(length));
    const nested = new Reader(reader.take(sub));
    if (!depth) yield [id, payload, sub];
    if (sub) yield* children(nested, depth + 1);
  }
}

export function readContainer(bytes: Uint8Array) {
  check(bytes instanceof Uint8Array, "Нужен массив байтов.");
  const reader = new Reader(bytes);
  check(reader.tag() === "VOX ", "Отсутствует сигнатура файла.");
  const version = reader.int();
  check(version === 150 || version === 200, "Неизвестная версия " + version + ".");
  check(
    reader.tag() === "MAIN" && reader.int() === 0 && reader.int() === reader.left,
    "Повреждён корневой блок MAIN.",
  );
  return { version, blocks: children(reader) };
}

export function blocks(bytes: Uint8Array) {
  return readContainer(bytes).blocks;
}

export function int32(n: number) {
  check(Number.isInteger(n) && n >= -2147483648 && n < 2147483648, "Число вне диапазона int32.");
  return n;
}

function fields(values: readonly Field[]) {
  const parts: Part[] = [];
  function add(value: Field) {
    if (typeof value === "number") parts.push(int32(value));
    else if (typeof value === "string") {
      const bytes = encoder.encode(value);
      parts.push(bytes.length, bytes);
    } else if (value instanceof Uint8Array) parts.push(value);
    else if (Array.isArray(value)) value.forEach(add);
    else {
      const pairs = Object.entries(value);
      add(pairs.length);
      for (const [key, field] of pairs) {
        add(key);
        add(String(field));
      }
    }
  }
  values.forEach(add);
  return parts;
}

// Plan the payload lengths first. Large XYZI arrays are generated directly
// in the final byte buffer, with no intermediate cell tuples or byte copy.
export class Writer {
  #blocks: Chunk[] = [];
  #length = 20;
  chunk(tag: string, ...values: Field[]) {
    const parts = fields(values);
    const length = parts.reduce<number>((sum, p) => sum + (typeof p === "number" ? 4 : p.length), 0);
    this.#blocks.push({ tag, length, parts });
    this.#length += length + 12;
  }
  model(volume: VoxelVolume) {
    this.chunk("SIZE", volume.size);
    const length = 4 + 4 * volume.count;
    this.#blocks.push({ tag: "XYZI", length, volume });
    this.#length += length + 12;
  }
  finish() {
    const bytes = new Uint8Array(int32(this.#length)),
      view = new DataView(bytes.buffer);
    let at = 0;
    const tag = (id: string) => {
      for (let i = 0; i < 4; i++) bytes[at++] = id.charCodeAt(i);
    };
    const write = (n: number) => {
      view.setInt32(at, n, true);
      at += 4;
    };
    tag("VOX ");
    write(200);
    tag("MAIN");
    write(0);
    write(bytes.length - 20);
    for (const block of this.#blocks) {
      tag(block.tag);
      write(block.length);
      write(0);
      if ("volume" in block) {
        write(block.volume.count);
        block.volume.forEach((x, y, z, c) => {
          bytes[at++] = x;
          bytes[at++] = y;
          bytes[at++] = z;
          bytes[at++] = c;
        });
      } else {
        for (const part of block.parts) {
          if (typeof part === "number") write(part);
          else {
            bytes.set(part, at);
            at += part.length;
          }
        }
      }
    }
    return bytes;
  }
}
