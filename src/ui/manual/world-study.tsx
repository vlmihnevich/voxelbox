import { picture, useChoices, type Launch } from "./content.ts";
import { Glyph } from "./icons.tsx";

const scenes = [
  {
    id: "Highlands",
    name: "Цитадель облаков",
    views: ["Острова и водопады", "Дворец и сады", "Королевский мост", "Воздушная почта"],
  },
  {
    id: "Metropolis",
    name: "Неоновый меридиан",
    views: ["Город с высоты", "Вокзал и экспрессы", "С уровня канала", "Дирижабль у башни"],
  },
];
export function WorldStudy({ launch }: { launch: Launch }) {
  const { params, choose } = useChoices();
  const scene = scenes.find((s) => s.id === params.get("scene")) ?? scenes[0];
  const slot = Number(params.get("view"));
  const index = Number.isInteger(slot) && slot >= 1 && slot <= scene.views.length ? slot - 1 : 0;
  // Switching locations keeps the corresponding framing, so the user
  // can compare either pair of perspectives without losing the angle.
  const shot = (i: number) => picture(scene.id.toLowerCase() + (i ? "-" + (i + 1) : ""));
  return (
    <figure className="manual-world">
      <div className="manual-places" role="group" aria-label="Сцена">
        {scenes.map((s) => (
          <button aria-pressed={scene === s} key={s.id} onClick={() => choose("scene", s.id)}>
            {s.name}
          </button>
        ))}
      </div>
      <img className="manual-shot" alt={scene.name + " · " + scene.views[index]} src={shot(index)} />
      <div className="manual-angles" role="group" aria-label="Ракурс">
        {scene.views.map((name, i) => (
          <button
            key={name}
            title={name}
            aria-label={"Вид " + (i + 1) + " · " + name}
            aria-pressed={index === i}
            onClick={() => choose("view", String(i + 1))}
          >
            <img src={shot(i)} alt="" />
          </button>
        ))}
      </div>
      <figcaption>
        <span aria-live="polite">
          Вид {index + 1} · {scene.views[index]}
        </span>
        <button
          className="manual-primary"
          onClick={() =>
            launch({ id: scene.id, plan: index === 1 ? "detail" : "overview", worldCamera: index })
          }
        >
          <Glyph name="cube" />
          Открыть этот вид
        </button>
      </figcaption>
    </figure>
  );
}
