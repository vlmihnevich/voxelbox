import type { VoxelDocument } from "../model/document.ts";
import type { RenderPanelOptions } from "./render.ts";
import type { Progressive } from "../render/progressive.ts";
import { errorText } from "../model/values.ts";
import {
  readEnvironment,
  decodeEnvironment,
  environmentChange,
  type EnvironmentImage,
} from "../render/environment.ts";

type EnvironmentOptions = Pick<RenderPanelOptions, "getSession" | "refresh"> & {
  engine: Progressive;
  draw(): void;
  showError(message: string): void;
};

// Source bytes belong to the document. Keep the decoded image in Progressive
// so edits to other properties and repeated draws can reuse the same texture.
export function renderEnvironment({
  getSession,
  refresh,
  draw,
  engine,
  showError,
}: EnvironmentOptions) {
  let generation = 0;

  function sync(doc: Pick<VoxelDocument, "environment">) {
    const source = doc.environment ?? null;
    if ((engine.environment?.source ?? null) !== source)
      engine.setEnvironment(source ? decodeEnvironment(source) : null);
  }

  function setEnvironment(image: EnvironmentImage | null, reset = false) {
    generation++;
    showError("");
    const session = getSession();
    const command = environmentChange(session.doc, image?.source ?? null, reset);
    if (!command || !session.execute(command)) return;
    engine.setEnvironment(image);
    refresh();
    draw();
  }

  async function load(file: File) {
    const doc = getSession().doc;
    const owner = doc.palette,
      source = doc.environment,
      request = ++generation;
    const current = () =>
      request === generation &&
      getSession().doc.palette === owner &&
      getSession().doc.environment === source;
    showError("");
    try {
      const image = await readEnvironment(file);
      if (current()) setEnvironment(image);
    } catch (reason) {
      if (current()) showError(errorText(reason));
    }
  }

  return {
    sync,
    load,
    reset(resetSettings: boolean) {
      setEnvironment(null, resetSettings);
    },
    cancel() {
      generation++;
    },
  };
}
