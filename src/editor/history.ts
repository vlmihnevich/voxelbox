import type { Layer } from "../model/document.ts";
import type { Selection } from "./mask.ts";

export interface Command {
  redo(): void;
  undo(): void;
  bytes?: number;
  chunks?: readonly number[];
  shared?: boolean;
  reordersPalette?: boolean;
  preservesSelection?: boolean;
  compact?(commands: Command[]): Command | null | undefined;
  discardDraft?(): void;
}

export type HistoryEntry = Command | symbol | null;
export type HistoryMethod = "execute" | "undo" | "redo" | "cancel";
interface HistoryDocument {
  invalidate(chunks?: readonly number[]): void;
}
interface Owner {
  doc: HistoryDocument;
  readonly placement?: object | null;
  clearSelection?(): void;
  captureSelection?(): SelectionState | null;
  restoreSelection?(state: SelectionState): void;
}
export type SelectionState = { layer: Layer; selection: Selection };
type SelectionEdit = {
  before: SelectionState | null;
  after: SelectionState | null;
};
type OnChange = (owner: Owner, method: HistoryMethod, command: Command) => void;
type Direction = "undo" | "redo";
type PropertyEdit = { object: object; key: PropertyKey; old: unknown; value: unknown };

const MAX_BYTES = 96 * 1024 * 1024;
const MAX_STEPS = 256;
const properties = new WeakMap<Command, PropertyEdit>();

export function propertyChange<T extends object, K extends keyof T>(
  object: T,
  key: K,
  // An optional key may be absent. Only accept undefined when it is a valid stored value.
  value: Required<T>[K],
  chunks?: readonly number[],
): Command | null {
  const old = object[key],
    existed = Object.hasOwn(object, key);
  if (old === value) return null;
  const command: Command = {
    redo: () => (object[key] = value),
    undo: () => {
      if (existed) object[key] = old;
      else delete object[key];
    },
  };
  if (chunks !== undefined) command.chunks = chunks;
  properties.set(command, { object, key, old, value });
  return command;
}

export function batch(parts: readonly (Command | null)[]): Command | null {
  const commands = parts.filter((part): part is Command => Boolean(part));
  if (!commands.length) return null;
  if (commands.length === 1) return commands[0];
  const first = properties.get(commands[0]);
  if (
    first &&
    commands.every((command) => {
      const p = properties.get(command);
      return p?.object === first.object && p.key === first.key;
    }) &&
    properties.get(commands[commands.length - 1])?.value === first.old
  )
    return null;
  const compact = commands[0].compact?.(commands);
  if (compact !== undefined) {
    if (compact && commands.every((c) => c.preservesSelection)) compact.preservesSelection = true;
    return compact;
  }
  const result: Command = {
    shared: commands.every((c) => c.shared),
    reordersPalette: commands.some((c) => c.reordersPalette),
    preservesSelection: commands.every((c) => c.preservesSelection),
    bytes: commands.reduce((n, c) => n + (c.bytes ?? 256), 0),
    redo() {
      for (const command of commands) command.redo();
    },
    undo() {
      for (let i = commands.length - 1; i >= 0; i--) commands[i].undo();
    },
  };
  // A missing list invalidates the whole document. An empty one keeps geometry intact.
  if (commands.every((c) => c.chunks != null))
    result.chunks = [...new Set(commands.flatMap((c) => c.chunks ?? []))];
  return result;
}

// Optional project-wide history. Commands retain their originating session,
// even when an undo is initiated while another model or the world is active.
export class Journal {
  #stroke: { owner: Owner; commands: Command[]; before: SelectionState | null } | null = null;
  #base: symbol | null = null;
  #bytes = 0;
  #owners = new WeakMap<Command, Owner>();
  #selections = new WeakMap<Command, SelectionEdit>();
  #maskReferences = new WeakMap<Uint32Array, number>();
  // Shared by this project's models, independent of other open projects.
  restoresSelection = false;
  onChange: OnChange | undefined;
  readonly undoStack: Command[] = [];
  readonly redoStack: Command[] = [];
  saved: HistoryEntry = null;

  constructor(onChange?: OnChange) {
    this.onChange = onChange;
  }
  get current(): HistoryEntry {
    return this.#stroke?.commands.at(-1) ?? this.undoStack.at(-1) ?? this.#base;
  }
  get dirty() {
    return this.current !== this.saved;
  }
  get strokeOwner() {
    return this.#stroke?.owner ?? null;
  }
  beginStroke(owner: Owner) {
    if (this.strokeOwner === owner) return false;
    this.endStroke();
    // A single console line can resize the grid and replace its mask before
    // endStroke. Capture the original layer and mask at the transaction boundary.
    this.#stroke = {
      owner,
      commands: [],
      before: this.restoresSelection ? (owner.captureSelection?.() ?? null) : null,
    };
    return true;
  }
  endStroke(cancel = false) {
    if (!this.#stroke) return false;
    const { owner, commands, before } = this.#stroke;
    const command = batch(commands);
    this.#stroke = null;
    if (cancel || !command) {
      command?.undo();
      // Shared resources can precede the first edit that materializes a
      // held shape key. Restore the draft after undoing the entire batch.
      const draft = commands.find((part) => part.discardDraft);
      draft?.discardDraft?.();
      const canceled = command ?? draft;
      if (canceled) this.#changed(owner, "cancel", canceled);
    } else this.#record(owner, command, before);
    return !!command;
  }
  #changed(owner: Owner, method: HistoryMethod, command: Command) {
    owner.doc.invalidate(command.chunks);
    this.onChange?.(owner, method, command);
  }
  // Both stacks can retain large masks. Count a shared immutable buffer
  // until the last command referencing it is dropped, even after trimming.
  #account(state: SelectionState | null, delta: 1 | -1) {
    const bits = state?.selection.mask?.bits;
    if (!bits) return;
    const previous = this.#maskReferences.get(bits) ?? 0;
    const count = previous + delta;
    if (previous === 0) this.#bytes += bits.byteLength;
    if (count === 0) this.#bytes -= bits.byteLength;
    if (count) this.#maskReferences.set(bits, count);
    else this.#maskReferences.delete(bits);
  }
  #forget(command: Command) {
    this.#bytes -= command.bytes ?? 256;
    const masks = this.#selections.get(command);
    if (!masks) return;
    this.#account(masks.before, -1);
    this.#account(masks.after, -1);
    this.#selections.delete(command);
  }
  #trim() {
    while (
      this.undoStack.length + this.redoStack.length > 1 &&
      (this.#bytes > MAX_BYTES || this.undoStack.length > MAX_STEPS)
    ) {
      const applied = this.undoStack.length > 0;
      const discarded = applied ? this.undoStack.shift() : this.redoStack.shift();
      if (!discarded) break;
      this.#forget(discarded);
      if (applied) this.#base = Symbol();
      if (this.saved === discarded) this.saved = applied ? this.#base : Symbol();
    }
  }
  #record(owner: Owner, command: Command, before: SelectionState | null) {
    this.#owners.set(command, owner);
    for (const dropped of this.redoStack) this.#forget(dropped);
    this.redoStack.length = 0;
    if (this.restoresSelection && owner.captureSelection && !command.preservesSelection) {
      this.#selections.set(command, { before, after: null });
      this.#account(before, 1);
    }
    this.undoStack.push(command);
    this.#bytes += command.bytes ?? 256;
    this.#trim();
  }
  execute(owner: Owner, command: Command | null) {
    if (!command) return false;
    if (this.#stroke && owner !== this.strokeOwner) this.endStroke();
    const before =
      this.#stroke || !this.restoresSelection ? null : (owner.captureSelection?.() ?? null);
    command.redo();
    if (this.#stroke) this.#stroke.commands.push(command);
    else this.#record(owner, command, before);
    this.#changed(owner, "execute", command);
    return true;
  }
  undo(initiator?: Owner) {
    return this.step(this.undoStack, this.redoStack, "undo", initiator);
  }
  redo(initiator?: Owner) {
    return this.step(this.redoStack, this.undoStack, "redo", initiator);
  }
  step(from: Command[], to: Command[], method: Direction, initiator?: Owner) {
    this.endStroke();
    const change = from.at(-1);
    if (!change) return false;
    const owner = this.#owners.get(change);
    if (!owner) return false;
    const masks = this.#selections.get(change);
    if (masks && method === "undo") {
      masks.after = this.restoresSelection ? (owner.captureSelection?.() ?? null) : null;
      this.#account(masks.after, 1);
    }
    change[method]();
    from.pop();
    to.push(change);
    if (!change.preservesSelection || owner.placement) owner.clearSelection?.();
    const mask = method === "undo" ? masks?.before : masks?.after;
    if (mask && this.restoresSelection) owner.restoreSelection?.(mask);
    if (masks && method === "redo") {
      this.#account(masks.after, -1);
      masks.after = null;
    }
    this.#trim();
    if (initiator !== owner) initiator?.clearSelection?.();
    this.#changed(owner, method, change);
    return true;
  }
}

export class History<D extends HistoryDocument = HistoryDocument> {
  readonly doc: D;
  readonly journal: Journal;
  constructor(doc: D, journal = new Journal()) {
    this.doc = doc;
    this.journal = journal;
  }
  get undoStack() {
    return this.journal.undoStack;
  }
  get redoStack() {
    return this.journal.redoStack;
  }
  get current(): HistoryEntry {
    return this.journal.current;
  }
  get saved() {
    return this.journal.saved;
  }
  set saved(entry: HistoryEntry) {
    this.journal.saved = entry;
  }
  get dirty() {
    return this.journal.dirty;
  }
  get inStroke() {
    return this.journal.strokeOwner === this;
  }
  beginStroke() {
    return this.journal.beginStroke(this);
  }
  endStroke(cancel = false) {
    return this.inStroke && this.journal.endStroke(cancel);
  }
  execute(command: Command | null) {
    return this.journal.execute(this, command);
  }
  undo() {
    return this.journal.undo(this);
  }
  redo() {
    return this.journal.redo(this);
  }
  step(from: Command[], to: Command[], method: Direction) {
    return this.journal.step(from, to, method, this);
  }
}
