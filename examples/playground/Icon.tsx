const paths = {
  settings:
    'm9 4 1-2h4l1 2 2 1 2-.2 2 3.5-1.3 1.8v3.8l1.3 1.8-2 3.5-2-.2-2 1-1 2h-4l-1-2-2-1-2 .2-2-3.5 1.3-1.8v-3.8L3 8.3l2-3.5L7 5l2-1ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z',
  up: 'M12 20V4m-7 7 7-7 7 7',
  performance:
    'M3 19a10 10 0 1 1 18 0H3ZM12 14l5-6M6 14H5m14 0h-1M8 9 7 8m5-2v1',
  inbox:
    'M3 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H7l-4 3V5Zm6 13h8l4 3V8',
  back: 'm14 5-7 7 7 7',
  pin: 'm14 3 7 7m-6-6-7 6H5l-1 1 9 9 1-1v-3l6-7M8 16l-5 5',
  mute: 'M12 4 6 9H3v6h3l6 5V4Zm5 6 5 5m0-5-5 5',
  more: 'M5 12h.2M12 12h.2M19 12h.2',
  pencil: 'm4 20 4-1L20 7l-3-3L5 16Zm11-14 3 3',
  checks: 'm2 12 4 4 10-10m-5 9 2 2L22 7',
  network:
    'M8 3H3v5h5ZM21 16h-5v5h5ZM8 5.5h8a2.5 2.5 0 0 1 0 5H8a4 4 0 0 0 0 8h8',
  code: 'm7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18',
  external: 'M6 18 18 6M6 6h12v12',
  chat: 'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4V6a2 2 0 0 1 2-2Z',
  headset:
    'M3 13v-2a9 9 0 0 1 18 0v5a2 2 0 0 1-2 2h-3v-8h3a2 2 0 0 1 2 2m-2 6q0 4-6 4h-1M3 13q0-3 2-3h3v8H5q-2 0-2-2Z',
  split:
    'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM12 4v16',
  reset: 'M3 10a9 9 0 1 1 2.4 8M3 4v6h6',
  copy: 'M9 9h12v12H9zM5 15H3V3h12v2',
  close: 'M6 6l12 12M6 18 18 6',
  check: 'm5 12 4.5 4.5L19 7',
  moon: 'M21 13a9 9 0 1 1-10-10 7.5 7.5 0 0 0 10 10Z',
  sun: 'M16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  sliders:
    'M3 7h3m4 0h11m-18 10h10m4 0h4M10 7a2 2 0 1 0-4 0 2 2 0 1 0 4 0Zm7 10a2 2 0 1 0-4 0 2 2 0 1 0 4 0Z',
  github:
    'M9 22v-3c-4 1-4-2-6-3m12 6v-3.5a3 3 0 0 0-.9-2.3c3.1-.4 6.4-1.5 6.4-7a5.4 5.4 0 0 0-1.4-3.7 5 5 0 0 0-.2-3.5S17.8 1.6 15 3.3a13 13 0 0 0-6 0C6.2 1.6 5.1 2 5.1 2a5 5 0 0 0-.2 3.5 5.4 5.4 0 0 0-1.4 3.7c0 5.5 3.3 6.6 6.4 7A3 3 0 0 0 9 18.5V22',
};

export function Icon({
  name,
  size = 16,
}: {
  name: keyof typeof paths;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
