import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { chapters, media, originals } from "voxelbox:manual";
import { videoRecipe, dimensions, ratio, runtime } from "../../model/movie-recipes.ts";
import { pathTo, picture, useChoices, lesson, type Launch } from "./content.ts";
import { Glyph } from "./icons.tsx";

const clips = chapters.flatMap((page) => {
  const film = videoRecipe(page.slug);
  return film ? [{ page, film }] : [];
});
export function Player({
  poster,
  src,
  alt,
  metadata = false,
  playButton = false,
}: {
  poster: string | undefined;
  src: string;
  alt: string;
  metadata?: boolean;
  playButton?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [controls, setControls] = useState(!playButton);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const watch = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) el.pause();
    });
    watch.observe(el);
    return () => {
      watch.disconnect();
      el.pause();
    };
  }, [src]);
  return (
    <>
      <video
        ref={ref}
        controls={controls}
        preload={metadata ? "metadata" : "none"}
        playsInline
        poster={poster}
        src={src}
        aria-label={alt}
        onPlay={() => setControls(true)}
      />
      {!controls && (
        <button
          type="button"
          className="film-play"
          aria-label={"Воспроизвести · " + alt}
          onClick={() => {
            const video = ref.current;
            if (!video) return;
            // Hand off to native playback, seeking, fullscreen and keyboard
            // controls. Keep the browser's fallback UI if playback fails.
            setControls(true);
            void video.play().then(
              () => video.focus({ preventScroll: true }),
              () => {},
            );
          }}
        >
          <Glyph name="play" />
        </button>
      )}
    </>
  );
}

// One player for every aspect ratio. Inactive entries are stills and do
// not keep decoders running. Only a user action starts playback.
export function VideoLibrary({ launch }: { launch: Launch }) {
  const { params, choose } = useChoices();
  const { page, film } = clips.find((item) => item.page.slug === params.get("clip")) ?? clips[0];
  const { width, height } = dimensions(film);
  const original = originals[page.slug];
  const asset = original ? original + ".mp4" : media[page.slug + ".mp4"];
  const action = lesson(page.slug);
  const poster = picture(page.slug);
  return (
    <div className="manual-home film-library">
      <Link className="manual-crumb" to="/docs/recipes">
        Рендер и видео
      </Link>
      <h1>Видеопримеры</h1>
      <select
        className="film-picker"
        aria-label="Видеопримеры"
        value={page.slug}
        onChange={(event) => choose("clip", event.currentTarget.value)}
      >
        {clips.map(({ page: item, film: clip }) => (
          <option value={item.slug} key={item.slug}>
            {item.title} · {ratio(clip)}
          </option>
        ))}
      </select>
      <div className="film-layout">
        <div className="film-main">
          <div
            className="film-screen"
            data-frame={film.size}
            style={{ aspectRatio: width + "/" + height }}
          >
            {asset ? (
              <Player
                key={page.slug}
                poster={poster}
                src={asset}
                alt={page.title}
                metadata
                playButton
              />
            ) : (
              <img src={poster} alt={page.title} />
            )}
          </div>
          <div className="film-caption" aria-live="polite">
            <h2>{page.title}</h2>
            <span>
              {ratio(film)} · {width} × {height} · {film.fps} fps · {runtime(film)}
            </span>
          </div>
          {original && (
            <div className="film-downloads">
              <Glyph name="download" />
              {["MP4", "WebM", "VBOX"].map((label) => (
                <a key={label} href={original + "." + label.toLowerCase()} download>
                  {label}
                </a>
              ))}
            </div>
          )}
          <div className="film-tools">
            {action && (
              <button className="manual-primary" onClick={() => launch(action.action)}>
                <Glyph name="cube" />
                {action.label}
              </button>
            )}
            <Link to={pathTo(page)}>
              Перейти к уроку <Glyph name="arrow" />
            </Link>
          </div>
        </div>
        <div className="film-list" role="group" aria-label="Видеопримеры">
          {clips.map(({ page: item, film: clip }) => (
            <button
              type="button"
              aria-pressed={page === item}
              key={item.slug}
              data-film={item.slug}
              onClick={() => {
                if (page !== item) choose("clip", item.slug);
              }}
            >
              <img src={picture(item.slug)} alt="" />
              <span>
                <strong>{item.title}</strong>
                <small>
                  {ratio(clip)} · {runtime(clip)}
                </small>
              </span>
              {item === page && <Glyph name="play" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
