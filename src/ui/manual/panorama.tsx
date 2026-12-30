// A single render, reprojected over a sphere. Use a CPU canvas so reading
// the guide never needs a second WebGL context or the editor's renderer.
import { useEffect, useRef, useState } from "react";
import { picture } from "./content.ts";

// Under file:// the browser treats a sibling WebP as cross-origin. Load
// its data URL on demand so getImageData works with default permissions.
async function textureImage(image: HTMLImageElement) {
  if (location.protocol === "file:") {
    const script = document.createElement("script");
    script.src = "./media/panorama.js";
    try {
      await new Promise<void>((resolve, reject: (error: Error) => void) => {
        script.onload = () => resolve();
        script.onerror = () => reject(Error("Cannot load panorama texture"));
        document.head.append(script);
      });
      if (!script.dataset.src) throw Error("Missing panorama texture");
      image = new Image();
      image.src = script.dataset.src;
    } finally {
      script.remove();
    }
  }
  await image.decode();
  return image;
}

function projector(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const texture = document.createElement("canvas");
  const w = (texture.width = image.naturalWidth),
    h = (texture.height = image.naturalHeight);
  const input = texture.getContext("2d"),
    ctx = canvas.getContext("2d");
  if (!ctx || !input) throw Error("Нет контекста 2D");
  input.drawImage(image, 0, 0);
  const pixels = input.getImageData(0, 0, w, h).data;
  const width = canvas.width,
    height = canvas.height;
  const frame = ctx.createImageData(width, height);
  const out = frame.data;
  const f = width / 2;
  return (yaw: number, pitch: number) => {
    const sn = Math.sin(pitch),
      cs = Math.cos(pitch);
    for (let y = 0; y < height; y++) {
      const up = (height / 2 - y - 0.5) / f;
      const vertical = sn + up * cs,
        depth = cs - up * sn;
      for (let x = 0; x < width; x++) {
        const side = (x + 0.5 - width / 2) / f;
        const a = 0.5 + (yaw + Math.atan2(side, depth)) / (2 * Math.PI);
        const b = 0.5 - Math.atan2(vertical, Math.sqrt(side * side + depth * depth)) / Math.PI;
        const u = (a - Math.floor(a)) * w,
          v = Math.min(h - 1, b * h);
        const i = Math.floor(u),
          j = Math.floor(v);
        const base = 4 * (i + w * j);
        const right = i === w - 1 ? base - 4 * i : base + 4;
        const next = j === h - 1 ? 0 : 4 * w;
        const target = 4 * (x + width * y),
          fx = u - i,
          fy = v - j;
        for (let k = 0; k < 3; k++) {
          const l = base + k,
            r = right + k;
          out[target + k] =
            (pixels[l] * (1 - fx) + pixels[r] * fx) * (1 - fy) +
            (pixels[l + next] * (1 - fx) + pixels[r + next] * fx) * fy;
        }
        out[target + 3] = 255;
      }
    }
    ctx.putImageData(frame, 0, 0);
  };
}
export function Panorama() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const source = useRef<HTMLImageElement>(null);
  const [ready, enable] = useState(false);
  const [flat, setFlat] = useState(false);
  const [yaw, setYaw] = useState(0);
  const [pitch, setPitch] = useState(0);
  const paint = useRef<ReturnType<typeof projector>>(undefined);
  const drag = useRef({ x: 0, y: 0 });
  const move = (dx: number, dy: number) => {
    setYaw((x) => x + dx);
    setPitch((y) => Math.min(1.48, Math.max(-1.48, y + dy)));
  };
  function reset() {
    setYaw(0);
    setPitch(0);
  }
  useEffect(() => {
    const img = source.current;
    let current = true;
    if (img)
      void textureImage(img)
        .then((texture) => {
          if (!canvas.current || !current) return;
          paint.current = projector(canvas.current, texture);
          enable(true);
        })
        .catch(() => {
          if (current) setFlat(true);
        });
    return () => {
      current = false;
    };
  }, []);
  useEffect(() => {
    if (!ready || flat) return;
    const id = requestAnimationFrame(() => paint.current?.(yaw, pitch));
    return () => cancelAnimationFrame(id);
  }, [yaw, pitch, flat, ready]);
  return (
    <figure className="manual-panorama">
      <img
        hidden={ready && !flat}
        src={picture("panorama")}
        ref={source}
        alt="Плоская развёртка набережной за стеной"
      />
      <canvas
        width={864}
        height={486}
        hidden={!ready || flat}
        ref={canvas}
        tabIndex={0}
        aria-label="Панорама города. Перетаскивайте изображение или используйте стрелки. Home возвращает исходный вид."
        onKeyDown={(e) => {
          switch (e.key) {
            case "ArrowLeft":
              move(-0.25, 0);
              break;
            case "ArrowRight":
              move(0.25, 0);
              break;
            case "ArrowUp":
              move(0, 0.18);
              break;
            case "ArrowDown":
              move(0, -0.18);
              break;
            case "Home":
              reset();
              break;
            default:
              return;
          }
          e.preventDefault();
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          drag.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.focus({ preventScroll: true });
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const k = 2.4 / e.currentTarget.clientWidth;
          move((drag.current.x - e.clientX) * k, (e.clientY - drag.current.y) * k);
          drag.current = { x: e.clientX, y: e.clientY };
        }}
      />
      {ready && (
        <figcaption>
          <span>{flat ? "360° × 180°" : "Тяните мышью или пальцем"}</span>
          <div>
            {!flat && <button onClick={reset}>В начало</button>}
            <button onClick={() => setFlat(!flat)}>{flat ? "Смотреть 360°" : "Развёртка"}</button>
          </div>
        </figcaption>
      )}
    </figure>
  );
}
