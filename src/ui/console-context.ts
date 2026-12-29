import type { EditorContext } from "./context.ts";
import type { Profile } from "./bindings.ts";
import type { worldEditor } from "./world.ts";
import type { palettePanel } from "./palette.ts";
import type { componentPanel } from "./components.ts";
import type { fileActions } from "./files.ts";
import type { libraryPanel } from "./library.ts";
import type { exchange } from "./exchange.ts";
import type { projects } from "./projects.ts";
import type { timeline } from "./timeline.ts";
import type { manipulation } from "./manipulation.ts";
import type { modifiers } from "./modifiers.ts";
import type { EditorSession } from "../editor/session.ts";
import type { Project } from "../scene/project.ts";
import type { Objects } from "../scene/objects.ts";
import type { commands } from "./console-catalog.ts";
import type { paletteActions } from "./console-palette.ts";
import type { resourceActions } from "./console-resources.ts";
import type { settings } from "./console-settings.ts";
import type { timelineCommands } from "./console-timeline.ts";

export type CommandName = keyof typeof commands;
export type ParsedCommand = { name: CommandName; args: string[]; sprites?: boolean };
export type Scope = "model" | "scene" | "shared" | "single";
export type ScopedCommand = ParsedCommand & { scope: Scope };
export type Owner = EditorSession | Project;
export type CommandResult = boolean | string;
export type ConsolePanelContext = Pick<
  EditorContext,
  | "getSession"
  | "getProject"
  | "getMode"
  | "getRender"
  | "isWorld"
  | "getTool"
  | "getColor"
  | "getDocuments"
  | "setColor"
  | "chooseTool"
  | "setMode"
  | "resetView"
  | "refresh"
  | "status"
  | "materialClipboard"
  | "canvas"
  | "camera"
  | "viewport"
  | "brush"
  | "views"
  | "interactions"
> & {
  getIndices: ReturnType<typeof palettePanel>["getIndices"];
  chooseIndices: ReturnType<typeof palettePanel>["choose"];
  recallPalette: ReturnType<typeof palettePanel>["recallPalette"];
  world: Pick<
    ReturnType<typeof worldEditor>,
    "level" | "getObjects" | "combine" | "setTool" | "tool" | "wrapGap"
  >;
  effects: Pick<ReturnType<typeof modifiers>, "filter" | "shader" | "shaderInputs">;
  manip: Pick<ReturnType<typeof manipulation>, "active" | "begin" | "undo" | "redo">;
  components: Pick<ReturnType<typeof componentPanel>, "openScene" | "openComponent">;
  files: Pick<ReturnType<typeof fileActions>, "suggestName" | "save">;
  interchange: Pick<ReturnType<typeof exchange>, "openExport">;
  library: Pick<ReturnType<typeof libraryPanel>, "open" | "place" | "capture">;
  catalog: Pick<ReturnType<typeof projects>, "duplicate" | "show">;
  time: Pick<
    ReturnType<typeof timeline>,
    "show" | "seek" | "seekKey" | "stop" | "addCurrent" | "deleteCurrent" | "reverse"
  >;
};
export interface ConsoleContext extends ConsolePanelContext {
  profile?: Profile;
  closeConsole(): boolean;
  getSlot(): number;
  setSlot(index: number): void;
  openShader(): boolean;
  togglePaletteFilter(): string;
}
export interface Execution extends ConsoleContext {
  palette: ReturnType<typeof paletteActions>;
  resources: ReturnType<typeof resourceActions>;
  objects: Objects | null;
  settings: ReturnType<typeof settings>;
  timeline?: ReturnType<typeof timelineCommands>;
}
