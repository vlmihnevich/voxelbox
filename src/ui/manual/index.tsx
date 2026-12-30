import { LanguageSelect } from "../i18n/language-select.tsx";
import { locale, subscribeLocale } from "../i18n/locale.ts";
import { createRoot } from "react-dom/client";
import {
  useState,
  useEffect,
  useRef,
  useMemo,
  useContext,
  createContext,
  useSyncExternalStore,
  type MouseEvent,
} from "react";
import {
  BrowserRouter,
  HashRouter,
  Routes,
  Route,
  Link,
  Navigate,
  useNavigate,
  useParams,
} from "react-router";
import { chapters, media, layout, type Chapter } from "voxelbox:manual";
import { useManualLocation, cover, picture, pathTo, contents, lesson, type Launch } from "./content.ts";
import { Brand, Glyph } from "./icons.tsx";
import { Chapters, Finder } from "./navigation.tsx";
import { appleKeys } from "../shortcut-label.ts";
import { WorldStudy } from "./world-study.tsx";
import { Comparison, FilmPlanner } from "./film.tsx";
import { Player, VideoLibrary } from "./videos.tsx";
import { videoRecipe, ratio, runtime } from "../../model/movie-recipes.ts";
import { Panorama } from "./panorama.tsx";
import { currentKeys, type KeyHints } from "../coach/commands.ts";
import { decorate, tourFor } from "./links.ts";
export { helpRoute } from "./links.ts";
const KeyContext = createContext<KeyHints>(currentKeys());

const recipes = chapters.filter((ch) => ch.recipe);
const root = "/docs";
const recipeRoot = root + "/recipes";
const wide = matchMedia("(min-width:1011px)");
function subscribeResize(change: () => void) {
  wide.addEventListener("change", change);
  return () => wide.removeEventListener("change", change);
}

function ClipLabel({ slug }: { slug: string }) {
  const film = videoRecipe(slug);
  if (!film && slug !== "extrude") return null;
  return (
    <b>
      <Glyph name="play" />
      {film ? ratio(film) + " · " + runtime(film) : "0:12"}
    </b>
  );
}
function Cards({ list }: { list: (Chapter | undefined)[] }) {
  const lang = useSyncExternalStore(subscribeLocale, locale);
  return (
    <div className="manual-cards">
      {list.map(
        (page) =>
          page && (
            <Link className="manual-card" to={pathTo(page)} key={page.slug}>
              {cover(page.slug) && (
                <div className={"manual-cover cover-" + page.slug}>
                  <img
                    alt=""
                    src={
                      page.slug === "camera"
                        ? picture("citadel")
                        : page.slug === "extrude"
                          ? picture("flag")
                          : cover(page.slug, lang)
                    }
                    loading="lazy"
                  />
                  <ClipLabel slug={page.slug} />
                </div>
              )}
              <div className="manual-card-info">
                <strong>{page.title}</strong>
                <Glyph name="arrow" />
              </div>
            </Link>
          ),
      )}
    </div>
  );
}

function Home() {
  return (
    <div className="manual-home">
      <header className="manual-intro">
        <div>
          <h1>Руководство Voxelbox</h1>
          <p>Попробуйте инструменты на готовых сценах или соберите свою первую модель.</p>
          <Link className="manual-primary" to="/docs/start">
            Начать с маяка <Glyph name="arrow" />
          </Link>
        </div>
        <img alt="Маяк с красным флагом и парусник в бухте" src={picture("island")} />
      </header>
      <h2>Первые шаги</h2>
      <Cards list={["first-model", "camera", "extrude"].map((key) => contents.get(key))} />
      <div className="manual-group-title">
        <h2>Рендер и видео</h2>
        <Link to={recipeRoot}>
          Все уроки <Glyph name="arrow" />
        </Link>
      </div>
      <Cards list={["monochrome", "waterfall", "orbit"].map((key) => contents.get(key))} />
      <h2>Работа со сценой</h2>
      <Cards list={["world", "worlds", "animation"].map((key) => contents.get(key))} />
      <div className="manual-tail">
        {["projects", "exchange", "shortcuts", "troubleshooting"].map((slug) => {
          const page = contents.get(slug);
          return (
            page && (
              <Link to={pathTo(page)} key={slug}>
                {page.title}
                <Glyph name="chevron" />
              </Link>
            )
          );
        })}
      </div>
    </div>
  );
}
function Recipes() {
  return (
    <div className="manual-home">
      <Link className="manual-crumb" to={root}>
        Руководство
      </Link>
      <h1>Рендер и видео</h1>
      <p>
        Откройте копию сцены с готовыми настройками или пройдите урок с подсказками на панелях
        редактора. Для своего ролика сначала{" "}
        <Link className="manual-crumb" to="/docs/video">
          подберите формат и длительность
        </Link>
        .
      </p>
      <div className="manual-group-title">
        <h2>Видеопримеры</h2>
        <Link to="/docs/videos">
          Смотреть подборку <Glyph name="play" />
        </Link>
      </div>
      <Cards list={recipes.filter((page) => videoRecipe(page.slug))} />
      <h2>Изображения</h2>
      <Cards list={recipes.filter((page) => !videoRecipe(page.slug))} />
    </div>
  );
}
function Missing() {
  return (
    <div className="manual-home">
      <h1>Такой главы нет</h1>
      <p>Проверьте адрес или найдите тему по названию.</p>
      <Link to={root} className="manual-primary">
        К оглавлению <Glyph name="arrow" />
      </Link>
    </div>
  );
}

function CopyLink() {
  const [state, set] = useState("Скопировать ссылку");
  async function copy() {
    try {
      await navigator.clipboard.writeText(location.href);
      set("Ссылка скопирована");
    } catch {
      set("Скопируйте адрес из строки браузера");
    }
    setTimeout(() => set("Скопировать ссылку"), 2000);
  }
  return (
    <button className="manual-copy" onClick={copy}>
      <Glyph name={state === "Ссылка скопирована" ? "check" : "link"} />
      {state}
    </button>
  );
}

function Markdown({ html, portable }: { html: string; portable: boolean }) {
  const keys = useContext(KeyContext);
  const { pathname } = useManualLocation();
  const nav = useNavigate();
  function follow(e: MouseEvent<HTMLDivElement>) {
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.shiftKey ||
      e.button !== 0 ||
      !(e.target instanceof Element)
    )
      return;
    const button = e.target.closest("button[data-copy-code]");
    if (button instanceof HTMLButtonElement) {
      const code = button.parentElement?.querySelector("code")?.textContent;
      if (code) void copyExample(button, code.trimEnd());
      return;
    }
    const link = e.target.closest("a");
    if (link?.dataset.route) {
      e.preventDefault();
      nav(link.dataset.route);
    }
  }
  // The build accepts local .md links and rejects raw HTML. No document,
  // console, query string or workspace content enters this markup.
  const body = html.replace(/href="([a-z0-9-]+)\.md"/g, (_, slug: string) => {
    const page = contents.get(slug);
    const destination = page ? pathTo(page) : root + "/" + slug;
    return 'data-route="' + destination + '" href="' + (portable ? "#" : "") + destination + '"';
  });
  const rendered = useMemo(
    () => decorate(body, keys, pathname.endsWith("/shortcuts")),
    [body, keys, pathname],
  );
  return (
    <div className="manual-markdown" onClick={follow} dangerouslySetInnerHTML={{ __html: rendered }} />
  );
}

async function copyExample(button: HTMLButtonElement, source: string) {
  try {
    await navigator.clipboard.writeText(source);
    button.textContent = "Скопировано";
  } catch {
    const code = button.parentElement?.querySelector("code");
    if (code) window.getSelection()?.selectAllChildren(code);
    button.textContent = appleKeys ? "Нажмите ⌘ C" : "Нажмите Ctrl C";
  }
  setTimeout(() => (button.textContent = "Копировать"), 2000);
}

function Illustration({ slug }: { slug: string }) {
  const lang = useSyncExternalStore(subscribeLocale, locale);
  if (slug === "panorama") return <Panorama />;
  if (slug === "shortcuts") return <KeyDemo />;
  const name = slug === "extrude" && lang !== "ru" ? "extrude-en" : slug;
  const img = cover(name, lang),
    video = media[name + ".mp4"];
  if (slug === "first-model")
    return (
      <figure className="manual-pair">
        <div>
          <img src={picture("desk-legs")} alt="Четыре бирюзовые ножки" />
          <figcaption>Четыре ножки · 96 вокселей</figcaption>
        </div>
        <div>
          <img src={picture("desk-done")} alt="Собранный столик с жёлтой столешницей" />
          <figcaption>Готовая модель · 384 вокселя</figcaption>
        </div>
      </figure>
    );
  if (!img && !video) return null;
  if (!video && picture(slug + "-before")) return <Comparison slug={slug} />;
  const alt =
    contents.get(slug)?.title ?? (slug === "trains" ? "Встреча двух экспрессов на эстакаде" : "Пример");
  return (
    <figure className={"manual-figure figure-" + slug}>
      {video ? (
        <Player poster={img} src={video} alt={alt} metadata={!!videoRecipe(slug)} />
      ) : (
        <img src={img} alt={alt} />
      )}
    </figure>
  );
}

function themeChanged(update: () => void) {
  const observer = new MutationObserver(update);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}
function KeyDemo() {
  const lang = useSyncExternalStore(subscribeLocale, locale);
  const dark = useSyncExternalStore(themeChanged, () =>
    document.documentElement.classList.contains("dark"),
  );
  const id = (dark ? "keys-dark" : "keys-light") + (lang === "ru" ? "" : "-en");
  const src = media[id + ".mp4"];
  return src ? (
    <figure className="manual-figure figure-keys">
      <Player
        key={id}
        src={src}
        poster={picture(id)}
        alt="Как найти кисть «Грань» и изменить её клавишу"
      />
      <figcaption>
        Через «Вид → Что это?» открываем статью о грани. Меняем G на Y и возвращаемся к инструменту с
        подсказкой.
      </figcaption>
    </figure>
  ) : null;
}

function Topic({ page, portable, launch }: { page: Chapter; portable: boolean; launch: Launch }) {
  const { pathname, search } = useManualLocation();
  const part = new URLSearchParams(search).get("section");
  const idx = chapters.indexOf(page);
  const action = lesson(page.slug);
  const article = useRef<HTMLElement>(null);
  const keys = useContext(KeyContext);
  function reveal(event: MouseEvent<HTMLElement>) {
    if (!(event.target instanceof Element)) return;
    const key = event.target.closest<HTMLButtonElement>("button[data-shortcut]");
    if (key) return launch({ shortcut: key.dataset.shortcut ?? "", label: key.dataset.label ?? "" });
    const command = event.target.closest<HTMLButtonElement>("button[data-doc-command]");
    if (!command) return;
    const container = command.closest("section") ?? event.currentTarget;
    const spotlight = tourFor(container, page.slug, command);
    launch({ spotlight });
  }
  function study() {
    if (!action || typeof action.action === "string" || !article.current) return;
    launch({ ...action.action, tour: tourFor(article.current, page.slug) });
  }
  const movie = videoRecipe(page.slug);
  const video = movie && ["portrait", "vertical", "square"].includes(movie.size);
  const desktop = useSyncExternalStore(subscribeResize, () => wide.matches);
  const [active, setActive] = useState(part ?? "");
  useEffect(() => {
    const scroll = document.getElementById("manual-scroll");
    if (!scroll) return;
    const headings = [...scroll.querySelectorAll<HTMLElement>(".manual-article section[id]")];
    const update = () => {
      const edge = scroll.getBoundingClientRect().top + Math.min(195, scroll.clientHeight * 0.28);
      const current = headings.findLast((el) => el.getBoundingClientRect().top <= edge);
      setActive(current?.id ?? "");
    };
    scroll.addEventListener("scroll", update, { passive: true });
    return () => scroll.removeEventListener("scroll", update);
  }, [page]);
  return (
    <div className={"manual-reader" + (video ? " with-clip" : "")}>
      <article className="manual-article" onClick={reveal} ref={article}>
        <div className="manual-crumb-row">
          <Link className="manual-crumb" to={page.recipe ? recipeRoot : root}>
            {page.section}
          </Link>
          <CopyLink />
          <a
            href={location.href}
            target="_blank"
            rel="noopener"
            title="Открыть в новой вкладке"
            aria-label="Открыть в новой вкладке"
          >
            <Glyph name="external" />
          </a>
        </div>
        <h1>{page.title}</h1>
        <div className="manual-lead">
          <Markdown html={page.lead} portable={portable} />
        </div>
        {action && (
          <div className="manual-tools">
            <button className="manual-primary" onClick={() => launch(action.action)}>
              <Glyph name="cube" />
              {action.label}
            </button>
            {typeof action.action === "object" &&
              page.paragraphs.some((p) => p.html.includes("data-doc-command")) && (
                <button type="button" className="manual-walk" onClick={study}>
                  <Glyph name="play" />
                  Пройти по шагам
                </button>
              )}
          </div>
        )}
        {page.slug === "shortcuts" && (
          <p className="manual-key-hint">
            Активный профиль · <strong>{keys.profile === "magic" ? "MagicaVoxel" : "Voxelbox"}</strong>.
            Нажмите на название команды, чтобы найти её в редакторе, или на клавишу рядом, чтобы увидеть
            назначение.
          </p>
        )}
        {page.slug === "video" ? (
          <FilmPlanner launch={launch} />
        ) : page.slug === "worlds" ? (
          <WorldStudy launch={launch} />
        ) : video ? (
          !desktop && (
            <div className="manual-inline-clip">
              <Illustration slug={page.slug} />
            </div>
          )
        ) : (
          <Illustration slug={page.slug} />
        )}
        {page.paragraphs.map((para) => (
          <section id={para.id} key={para.id} tabIndex={-1}>
            <h2>{para.title}</h2>
            <Markdown html={para.html} portable={portable} />
            {page.slug === "worlds" && para.id === "part-3" && <Illustration slug="trains" />}
            {page.slug === "monochrome" && para.id === "part-2" && <Comparison slug={page.slug} />}
          </section>
        ))}
        <nav className="manual-pages" aria-label="По порядку">
          {[chapters[idx - 1], chapters[idx + 1]].map(
            (ch, i) =>
              ch && (
                <Link key={ch.slug} to={pathTo(ch)}>
                  <small>{i ? "Дальше" : "Назад"}</small>
                  {ch.title}
                </Link>
              ),
          )}
        </nav>
      </article>
      <aside className="manual-outline">
        {video && desktop && <Illustration slug={page.slug} />}
        <h2>На этой странице</h2>
        {page.paragraphs.map((para) => (
          <Link
            key={para.id}
            to={
              pathname +
              "?" +
              new URLSearchParams({
                ...Object.fromEntries(new URLSearchParams(search)),
                section: para.id,
              }).toString()
            }
            aria-current={para.id === active ? "location" : undefined}
          >
            {para.title}
          </Link>
        ))}
      </aside>
    </div>
  );
}
type Props = { portable: boolean; launch: Launch; restore: number; hints: KeyHints };
function Reader(props: Props) {
  const { slug } = useParams();
  const { search } = useManualLocation();
  if (slug === "shorts-mono" || slug === "shorts-color") {
    return (
      <Navigate
        replace
        to={recipeRoot + "/" + (slug === "shorts-mono" ? "monochrome" : "waterfall") + search}
      />
    );
  }
  const page = contents.get(slug ?? "");
  return page ? <Topic key={page.slug} page={page} {...props} /> : <Missing />;
}

function Handbook(props: Props) {
  const { pathname, search } = useManualLocation();
  const [nav, setNav] = useState(false);
  const [finder, setFinder] = useState(false);
  const searchButton = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLDivElement>(null);
  const lastPath = useRef("");
  const section = new URLSearchParams(search).get("section");
  const command = new URLSearchParams(search).get("control");
  const closeFinder = () => {
    setFinder(false);
    searchButton.current?.focus();
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (((e.metaKey || e.ctrlKey) && e.code === "KeyK") || (e.key === "/" && !finder)) {
        e.preventDefault();
        e.stopPropagation();
        setFinder(true);
        setNav(false);
      } else if (e.key === "Escape" && (finder || nav)) {
        e.preventDefault();
        e.stopPropagation();
        if (finder) closeFinder();
        else setNav(false);
      }
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [finder, nav]);
  useEffect(() => {
    document.title =
      (contents.get(pathname.split("/").at(-1) ?? "")?.title ??
        (pathname === recipeRoot
          ? "Рендер и видео"
          : pathname === "/docs/videos"
            ? "Видеопримеры"
            : "Руководство")) + " · Voxelbox";
    const heading =
      section && /^part-\d+$/.test(section) ? document.getElementById(section) : undefined;
    const link = command
      ? [
          ...(heading ?? main.current ?? document).querySelectorAll<HTMLElement>(
            "button[data-doc-command]",
          ),
        ].find((b) => b.dataset.docCommand === command)
      : undefined;
    if (link) link.classList.add("manual-current");
    const target = link ?? heading;
    const y = lastPath.current ? 0 : props.restore;
    const align = () => {
      if (target && !y) target.scrollIntoView({ block: link ? "center" : "start" });
      else main.current?.scrollTo({ top: y });
    };
    align();
    const start = main.current?.scrollTop;
    let current = true;
    if (target || y) {
      const images = main.current?.querySelectorAll("img:not([loading=lazy])") ?? [];
      const pending = Array.from(images).filter((i) => i instanceof HTMLImageElement && !i.complete);
      if (pending.length)
        void Promise.allSettled(pending.map((i) => i instanceof HTMLImageElement && i.decode())).then(
          () => {
            if (current && main.current?.scrollTop === start) align();
          },
        );
    }
    if (lastPath.current !== pathname) main.current?.focus({ preventScroll: true });
    lastPath.current = pathname;
    setNav(false);
    return () => {
      current = false;
      link?.classList.remove("manual-current");
    };
  }, [pathname, section, command]);
  return (
    <>
      <style>{layout}</style>
      <div className="manual-shell">
        <header className="manual-top">
          <button
            className="manual-toggle"
            aria-label="Содержание"
            aria-expanded={nav}
            aria-controls="manual-chapters"
            onClick={() => setNav(!nav)}
          >
            <Glyph name={nav ? "close" : "menu"} />
          </button>
          <Link to={root} className="manual-brand">
            <Brand />
            Voxelbox<span>Руководство</span>
          </Link>
          <button
            className="manual-search"
            onClick={() => {
              setNav(false);
              setFinder(true);
            }}
            ref={searchButton}
            aria-label="Найти в руководстве"
          >
            <Glyph name="search" />
            <span>Найти команду или урок</span>
            <kbd>{appleKeys ? "⌘ K" : "Ctrl K"}</kbd>
          </button>
          <div className="manual-settings">
            <LanguageSelect compact />
            <button
              className="manual-exit"
              onClick={() => props.launch()}
              title="Вернуться в редактор (Esc)"
            >
              <Glyph name="back" />В редактор
            </button>
          </div>
        </header>
        <div className="manual-work">
          {nav && <div className="manual-dim" onClick={() => setNav(false)} />}
          <Chapters open={nav} close={() => setNav(false)} />
          <div className="manual-scroll" id="manual-scroll" role="main" ref={main} tabIndex={-1}>
            <Routes>
              <Route path="/docs" element={<Home />} />
              <Route path="/docs/recipes" element={<Recipes />} />
              <Route path="/docs/videos" element={<VideoLibrary launch={props.launch} />} />
              <Route path="/docs/recipes/:slug" element={<Reader {...props} />} />
              <Route path="/docs/:slug" element={<Reader {...props} />} />
              <Route path="*" element={<Missing />} />
            </Routes>
          </div>
        </div>
        {finder && <Finder onClose={closeFinder} hints={props.hints} />}
      </div>
    </>
  );
}
export function mountManual(host: HTMLElement, props: Props) {
  const app = createRoot(host);
  const Router = props.portable ? HashRouter : BrowserRouter;
  app.render(
    <Router>
      <KeyContext.Provider value={props.hints}>
        <Handbook {...props} />
      </KeyContext.Provider>
    </Router>,
  );
  return () => app.unmount();
}
