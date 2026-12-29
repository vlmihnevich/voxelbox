import type { Brush, BrushTool } from "../editor/brushes.ts";
import type { EditorSession } from "../editor/session.ts";
import type { VoxelDocument } from "../model/document.ts";
import type { VoxelVolume } from "../model/volume.ts";
import type { Material } from "../model/materials.ts";
import type { Project } from "../scene/project.ts";
import type { WorldVolume } from "../scene/volume.ts";
import type { OrbitCamera } from "../view/camera.ts";
import type { viewpoints } from "../view/viewpoints.ts";
import type { Viewport } from "../view/viewport.ts";
import type { download } from "./download.ts";
import type { renderPanel } from "./render.ts";
import type { interactionOptions } from "./interaction-options.ts";

export type EditMode = "model" | "world";
export type Mode = EditMode | "render";
export type Status = (text: string) => void;
export type Refresh = () => void;
export type MaterialClipboard = { value?: Material; onCopy?(): void };
export type RenderPanel = ReturnType<typeof renderPanel>;

// The editor shell owns the active project, camera and tools. Panels that
// need just a subset take Pick<EditorContext, ...> or their own small input.
export interface EditorContext {
  getSession(): EditorSession;
  getProject(): Project;
  getMode(): Mode;
  getRender(): RenderPanel | undefined;
  isWorld(): boolean;
  getTool(): BrushTool;
  getColor(): number;
  getDocuments(): VoxelDocument[];
  getVolume(): VoxelVolume | WorldVolume;
  setColor(index: number): void;
  chooseTool(name: BrushTool): void;
  setMode(next: Mode | "return"): Promise<void>;
  resetView(): void;
  refresh: Refresh;
  redraw: Refresh;
  status: Status;
  download: typeof download;
  materialClipboard: MaterialClipboard;
  canvas: HTMLCanvasElement;
  camera: OrbitCamera;
  viewport: Viewport;
  brush: Brush;
  views: ReturnType<typeof viewpoints>;
  interactions: ReturnType<typeof interactionOptions>;
}
