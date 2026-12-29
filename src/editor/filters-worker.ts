import { errorText } from "../model/values.ts";
import { readFilterRequest } from "./filter-messages.ts";
import { applyFilter } from "./filters.ts";
import { runShader } from "./filters-shader.ts";

self.onmessage = (event: MessageEvent<unknown>) => {
  try {
    const { data, options } = readFilterRequest(event.data);
    const after = options.action === "shader" ? runShader(data, options) : applyFilter(data, options);
    const before = data.source;
    self.postMessage({ before, after }, { transfer: [before.buffer, after.buffer] });
  } catch (error) {
    self.postMessage({ error: errorText(error) });
  }
};
