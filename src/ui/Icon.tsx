const icons = {
  guide: 'M2 4h7v1h2v11H9v-1H2ZM18 4h-5v1h-2v11h2v-1h5Z',
  close: 'M4 4l12 12M16 4L4 16',
  atlas:
    'M2 13h2m0 0 1.5 2 2.5 1h4l2.5-1 1.5-2 1-3-1-3-1.5-2L12 4H8L5.5 5 4 7l-1 3 1 3ZM1 13l2-2m-2 2 2 1 4-1 9-4 3-2-1-1h-2',
  mail: 'M2 4h16v12H2ZM2 5l8 6 8-6',
  settings: 'M2 5h3m3 0h10M2 15h10m3 0h3M5 3h3v4H5zM12 13h3v4h-3z',
  muted: 'M2 8h3l4-4v12l-4-4H2ZM13 8l5 5m-5 0 5-5',
  audio: 'M2 8h3l4-4v12l-4-4H2ZM12 7l2 2v2l-2 2m3-9 3 4v4l-3 4',
  screen: 'M2 7V2h5m6 0h5v5m0 6v5h-5m-6 0H2v-5',
  back: 'M9 4l-6 6 6 6m-6-6h15',
  next: 'M11 4l6 6-6 6m6-6H2',
  tide: 'M5 9V7l2-3h6l2 3v2M2 10h2l2-1h2l3 2h2l2-1h3M2 15h2l2-1h2l3 2h2l2-1h3',
  replay: 'M3 4v5h5M3 9l2-4 3-2h4l4 2 2 4v3l-2 3-4 2H8l-4-2M10 7v4l3 1',
  play: 'M5 3l11 7-11 7Z',
  pause: 'M6 3v14m7-14v14',
  pin: 'M6 3h8l-1 7 3 3H4l3-3-1-7M10 13v5',
} as const
export function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      className="icon"
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
    >
      <path d={icons[name]} />
    </svg>
  )
}
