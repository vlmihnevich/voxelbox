const paths = {
  download: "M12 3v12M7 10l5 5 5-5M3 16v5h18v-5",
  external: "M10 5H4v15h15v-6M14 4h6v6M20 4 9 15",
  book: "M12 6C9 4 6 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2Zm0 0v15",
  search: "M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM15.5 15.5 21 21",
  back: "M20 12H4l7-7m-7 7 7 7",
  arrow: "M4 12h16l-7-7m7 7-7 7",
  chevron: "m9 6 6 6-6 6",
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "m6 6 12 12M6 18 18 6",
  play: "M7 4v16l13-8Z",
  copy: "M8 8h12v13H8ZM4 16V4h12",
  check: "m4 12 5 5 11-11",
  down: "m6 9 6 6 6-6",
  up: "m6 15 6-6 6 6",
  cube: "M12 2 21 7v10l-9 5-9-5V7ZM3 7l9 5 9-5M12 12v10",
  link: "m9 15 6-6m-9 2-1 1a5 5 0 0 0 7 7l1-1m5-5 1-1a5 5 0 0 0-7-7l-1 1",
};
export function Glyph({ name }: { name: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 24 24" className="icon" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
export function Brand() {
  return (
    <svg viewBox="0 0 32 32" height={29} width={29} aria-hidden="true">
      <path
        fill="#a2f8e4"
        d="m16 1 6.4 3.4-6.4 3.5-6.4-3.5ZM8 5.3l6.4 3.5L8 12.3 1.6 8.8Zm16 0 6.4 3.5-6.4 3.5-6.4-3.5Z"
      />
      <path fill="#62e2c1" d="M1.6 10.6 8 14v6.4l6.9 3.7V31L1.6 23.7Z" />
      <path fill="#2dbf9d" d="M30.4 10.6 24 14v6.4l-6.9 3.7V31l13.3-7.3Z" />
      <path fill="#eafff9" d="M16 9.8 22.4 13.3 16 16.8 9.6 13.3Z" />
      <path fill="#75eacf" d="M9.6 15 16 18v4.4l-6.4-3Z" />
    </svg>
  );
}
