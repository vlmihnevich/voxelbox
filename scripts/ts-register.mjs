// Node releases with native erasable TypeScript load the source unchanged.
// Older Node installations use the same esbuild transform as the dev server.
if (!process.features?.typescript) {
  const { register } = await import("node:module");
  register("./ts-loader.mjs", import.meta.url);
}
