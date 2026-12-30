import { useState } from "react";
import { frameFormats } from "../../model/frame-size.ts";
import { formatFrames } from "../frame-label.ts";
import { picture, useChoices, type Launch } from "./content.ts";
import { Glyph } from "./icons.tsx";

const comparisons: Readonly<Partial<Record<string, [string, string]>>> = {
  monochrome: ["Исходные цвета", "Монохром"],
  studio: ["Обычный свет", "Студия"],
  night: ["Дневной свет", "Ночь и неон"],
  shadows: ["Солнце 60°", "Солнце 16°"],
  macro: ["Диафрагма 0", "Диафрагма 1,4"],
  denoise: ["Без фильтра", "Фильтр 0,72"],
  relief: ["Материалы сцены", "Глина"],
};
export function Comparison({ slug }: { slug: string }) {
  const [split, set] = useState(44);
  const pair = comparisons[slug];
  const before = picture(slug + "-before"),
    after = picture(slug);
  if (!before || !after || !pair) return null;
  return (
    <figure className={"manual-compare compare-" + slug}>
      <div className="manual-reveal">
        <img alt={pair[1]} src={after} />
        <img alt={pair[0]} src={before} style={{ clipPath: "inset(0 " + (100 - split) + "% 0 0)" }} />
        <div className="manual-divider" style={{ left: split + "%" }} aria-hidden="true">
          <span>
            <Glyph name="chevron" />
            <Glyph name="chevron" />
          </span>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          value={split}
          onChange={(e) => set(e.currentTarget.valueAsNumber)}
          aria-label={"Сравнить. Слева — " + pair[0] + ", справа — " + pair[1]}
          aria-valuetext={split + "% исходного кадра"}
        />
      </div>
      <figcaption>
        <button onClick={() => set(100)}>{pair[0]}</button>
        <button onClick={() => set(50)} title="Вернуть разделитель в центр">
          Сравнить
        </button>
        <button onClick={() => set(0)}>{pair[1]}</button>
      </figcaption>
    </figure>
  );
}
const preview = {
  vertical: "waterfall",
  "portrait-hd": "waterfall",
  classic: "framing-classic",
  square: "framing-square",
  portrait: "framing-portrait",
  hd: "framing-wide",
  "full-hd": "framing-wide",
  uhd: "framing-wide",
  panorama: "framing-pano",
};
export function FilmPlanner({ launch }: { launch: Launch }) {
  const { params, choose } = useChoices();
  const rates = [12, 24, 25, 30, 50, 60];
  const fps = rates.find((n) => n === Number(params.get("fps"))) ?? 24;
  const duration = params.get("seconds") ?? "5";
  const requested = params.get("format");
  const size =
    frameFormats.find((f) => f.id === (requested === "shorts" ? "vertical" : requested)) ??
    frameFormats[0];
  const format = params.get("container") === "webm" ? "webm" : "mp4";
  const seconds = Number(duration);
  const valid = Number.isInteger(seconds) && seconds >= 1 && seconds <= 60;
  const frames = seconds * fps;
  return (
    <form
      className="manual-film"
      aria-label="Параметры ролика"
      onSubmit={(event) => {
        event.preventDefault();
        if (valid)
          launch({
            id: "Falls",
            plan: "overview",
            recipe: "waterfall",
            movie: { size, fps, frames, format },
          });
      }}
    >
      <div className="manual-framing">
        <img src={picture(preview[size.id])} alt={"Башня водопада, " + size.label} />
      </div>
      <div className="manual-controls">
        <label>
          Размер кадра
          <select value={size.id} onChange={(e) => choose("format", e.currentTarget.value)}>
            {frameFormats.map((fmt) => (
              <option key={fmt.id} value={fmt.id}>
                {fmt.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Формат файла
          <select value={format} onChange={(e) => choose("container", e.currentTarget.value)}>
            <option value="mp4">MP4 · H.264</option>
            <option value="webm">WebM · VP9</option>
          </select>
        </label>
        <div>
          <label>
            Секунды
            <input
              type="number"
              min="1"
              max="60"
              step="1"
              required
              value={duration}
              onChange={(e) => choose("seconds", e.currentTarget.value)}
            />
          </label>
          <label>
            Кадр/с
            <select value={fps} onChange={(e) => choose("fps", e.currentTarget.value)}>
              {rates.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>
        <output>
          {valid
            ? size.width + " × " + size.height + " · " + formatFrames(frames)
            : "Выберите от 1 до 60 секунд"}
        </output>
        <button className="manual-primary" disabled={!valid}>
          <Glyph name="cube" />
          Открыть с настройками
        </button>
      </div>
    </form>
  );
}
