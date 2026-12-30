const el = (id) => document.getElementById(id);
const picture = el("picture"),
  wipe = el("wipe");
const buttons = [...document.querySelectorAll("button[data-view]")];
const format = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const descriptions = {
  split: "Drag the boundary on the image or move it with the arrow keys.",
  original: "The original frame from MagicaVoxel 0.99.7.2 Win64, captured with the 6 key.",
  editor: "A frame saved with PNG in Voxelbox Render mode.",
  diff: "The lighter the area, the larger the difference. Each channel is amplified 4 times for visibility.",
};
function choose(mode) {
  picture.dataset.view = mode;
  for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.view === mode));
  el("instruction").textContent = descriptions[mode];
}
for (const b of buttons) b.onclick = () => choose(b.dataset.view);
function split() {
  const value = wipe.valueAsNumber;
  picture.style.setProperty("--split", value + "%");
  const width = picture.clientWidth;
  document.querySelector(".left").hidden = (value * width) / 100 < 123;
  document.querySelector(".right").hidden = ((100 - value) * width) / 100 < 106;
}
wipe.oninput = split;
new ResizeObserver(split).observe(picture);
async function raster(image) {
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}
let revision = 0;
async function measure(ticket) {
  const [original, editor] = await Promise.all([raster(el("original")), raster(el("editor"))]);
  if (ticket !== revision) return;
  const { width, height } = original;
  if (width !== editor.width || height !== editor.height) throw Error("The frame sizes differ.");
  el("size").textContent = width + " × " + height;
  const samples = width * height,
    counts = new Uint32Array(3 * 255 + 1);
  const diff = el("diff");
  diff.width = width;
  diff.height = height;
  const ctx = diff.getContext("2d");
  const pixels = ctx.createImageData(width, height);
  let total = 0;
  for (let i = 0; i < samples * 4; i += 4) {
    let delta = 0;
    for (let j = 0; j < 3; j++) {
      const d = Math.abs(original.data[i + j] - editor.data[i + j]);
      delta += d;
      pixels.data[i + j] = 4 * d;
    }
    pixels.data[i + 3] = 255;
    counts[delta]++;
    total += delta;
  }
  ctx.putImageData(pixels, 0, 0);
  function percentile(q) {
    let n = 0;
    for (let i = 0; i < counts.length; i++) if ((n += counts[i]) >= q * samples) return i / 3;
  }
  const mae = total / (samples * 3);
  const percent = (100 * mae) / 255;
  el("mae").textContent = format.format(mae);
  el("percent").textContent = format.format(percent) + "%";
  el("percent").dataset.value = String(percent);
  el("tolerance").textContent = percent <= 5 ? "Within the 5% tolerance" : "Exceeds the 5% tolerance";
  el("tolerance").classList.toggle("over", percent > 5);
  el("median").textContent = format.format(percentile(0.5));
  el("p95").textContent = format.format(percentile(0.95));
  function sample(x, y) {
    el("position").textContent = x + ", " + y;
    for (const [id, image] of [
      ["a", original],
      ["b", editor],
    ]) {
      const index = 4 * (x + y * width),
        rgb = image.data.subarray(index, index + 3);
      el(id).textContent = rgb.join(" ");
      el(id + "-color").style.backgroundColor = "rgb(" + rgb.join(",") + ")";
    }
  }
  sample(width >> 1, height >> 1);
  picture.onpointermove = (event) => {
    const box = picture.getBoundingClientRect();
    const at = (n, size) => Math.min(size - 1, Math.max(0, Math.floor(n * size)));
    sample(
      at((event.clientX - box.left) / box.width, width),
      at((event.clientY - box.top) / box.height, height),
    );
  };
}
const cameras = [...document.querySelectorAll("[data-camera]")];
const images = [el("original"), el("editor")];
const first = images.map((image) => image.getAttribute("src"));
const harborSource = el("source").getAttribute("href");
const variants = new Map([...el("variant").options].map((option) => [option.value, option]));
let harborCamera = "ortho";
async function selectCamera(mode) {
  if (!variants.has(mode) && !cameras.some((button) => button.dataset.camera === mode)) mode = "ortho";
  const ticket = ++revision;
  const isZoom = mode === "perspective";
  const variant = variants.get(mode);
  if (variant) el("variant").value = mode;
  else harborCamera = mode;
  el("variant").hidden = !variant;
  el("cameras").hidden = !!variant;
  el("harbor").setAttribute("aria-pressed", String(!variant));
  el("samples").setAttribute("aria-pressed", String(!!variant));
  const scene = variant ? "Material samples" : "Bay";
  el("scene-name").textContent = scene;
  el("spp").textContent = mode === "glazing256" ? "256" : "64";
  el("setup").textContent = variant
    ? "All variants use the same blocks, floor and striped wall. Only the materials change. For the three glass blocks you can compare results at 64 and 256 samples."
    : "The first view is orthographic, the second is in perspective with a 26° lens angle. Lighting, scattering and random path selection may differ.";
  const model = mode === "glazing256" ? variants.get("glazing") : variant;
  el("source").href = model ? model.dataset.src : harborSource;
  el("source").download = model
    ? model.value[0].toUpperCase() + model.value.slice(1) + "Saved.vox"
    : "Harbor-Resaved.vox";
  for (const b of cameras) b.setAttribute("aria-pressed", String(b.dataset.camera === mode));
  picture.setAttribute("aria-busy", "true");
  el("error").textContent = "";
  for (const id of ["mae", "median", "p95", "a", "b", "percent"]) el(id).textContent = "—";
  el("tolerance").textContent = "";
  delete el("percent").dataset.value;
  picture.onpointermove = null;
  images.forEach((image, i) => {
    const src = variant
      ? variant.dataset[i ? "second" : "first"]
      : isZoom
        ? image.dataset.perspective
        : first[i];
    image.alt = scene + " in " + (i ? "Voxelbox" : "MagicaVoxel");
    if (image.getAttribute("src") !== src) image.src = src;
  });
  try {
    await measure(ticket);
    if (ticket === revision) el("slot").textContent = isZoom ? "Slot 2 · 26°" : "Slot 1";
  } catch (error) {
    if (ticket === revision) el("error").textContent = error.message;
  } finally {
    if (ticket === revision) picture.setAttribute("aria-busy", "false");
  }
}
function show(id) {
  if (location.hash === "#" + id) return;
  picture.setAttribute("aria-busy", "true");
  location.hash = id;
}
for (const b of cameras) b.onclick = () => show(b.dataset.camera);
el("harbor").onclick = () => show(harborCamera);
el("samples").onclick = () => show(el("variant").value);
el("variant").onchange = () => show(el("variant").value);
window.addEventListener("hashchange", () => selectCamera(location.hash.slice(1)));
// The standalone file embeds all PNGs. Its controls can be painted before
// the browser finishes parsing the page and attaches the handlers.
for (const control of document.querySelectorAll("button[disabled],#wipe")) control.disabled = false;
selectCamera(location.hash.slice(1));
