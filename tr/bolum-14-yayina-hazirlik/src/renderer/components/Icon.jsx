// Icon.jsx — Küçük çizgi simgeler (SVG), Bölüm 12'deki gibi.

const PATHS = {
  pos: 'M4 4h16v10H4zM8 18h8M12 14v4M7 8h5',
  products: 'M3 7l9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10',
  stock: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  reports: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .2-1.5-1.5L16.7 5l-3-1-1 2h-1.4l-1-2-3 1 .2 1.7L6 8.2 4 8l-1 3 2 1v1.4l-2 1 1 3 2-.2 1.5 1.5L7.3 21l3 1 1-2h1.4l1 2 3-1-.2-1.7 1.5-1.5 2 .2 1-3-2-1z',
  display: 'M3 5h18v11H3zM8 20h8M12 16v4',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  delete: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  print: 'M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z',
  scan: 'M4 7V4h3M17 4h3v3M20 17v3h-3M7 20H4v-3M7 8v8M10 8v8M13 8v8M16 8v8',
};

export default function Icon({ name }) {
  return (
    <svg className="svg-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
