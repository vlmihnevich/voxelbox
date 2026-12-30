// At the editor URL the document's load event must include its command
// handlers. The handbook and offline shell can instead start at start.ts
// without a WebGL context. ESM initializes each module once per page.
import "./start.ts";
import "./app.ts";
