import type { RecipeId } from "./lessons.ts";
import type { ExampleRequest } from "../../io/example-worker.ts";
import type { VideoFormat } from "../../io/video.ts";
import type { FrameSize } from "../../model/frame-size.ts";
import type { GuideAction, Tour } from "../coach/commands.ts";

export type Lesson = ExampleRequest & {
  recipe?: RecipeId;
  worldCamera?: number;
  tour?: Tour;
  movie?: { size: FrameSize; fps: number; frames: number; format: VideoFormat };
};
export type EditorAction = "editor" | "examples" | "new" | "keys" | Lesson | GuideAction;

export function isPortable() {
  return (
    location.protocol === "file:" ||
    location.pathname.endsWith(".html") ||
    document.documentElement.hasAttribute("data-hash-router")
  );
}
export function manualHref(slug = "") {
  return (isPortable() ? "#" : "") + "/docs" + (slug ? "/" + slug : "");
}
