/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The Projects4Me line icon set (design system D3): every icon AppUi::Icon draws.
 *
 * Each icon is drawn on a 24-unit grid and rendered at 16px with a 1.8px stroke in `currentColor` (the stroke width
 * is set on the `svg`, see `STROKE_WIDTH`). An icon has
 * - `d`: the stroked outline (round caps and joins), and optionally
 * - `fill`: shapes filled with `currentColor` (solid variants such as `bell`, carets, dots), and
 * - `transform`: an SVG transform for mirrored variants (`thumbs-down`).
 *
 * The names are today's Font Awesome 4 names, so no caller changes; `ALIASES` maps the Font Awesome synonyms
 * (`trash-o`, `warning`) onto one drawing. Add an icon here before using a new name.
 *
 * @module utils/icon-set
 */

/**
 * The SVG coordinate box every icon is drawn in.
 *
 * @property VIEW_BOX
 * @type String
 * @public
 */
export const VIEW_BOX = '0 0 24 24';

/**
 * The stroke width in grid units: 1.8px at the 16px icon size (1.8 × 24 / 16).
 *
 * @property STROKE_WIDTH
 * @type String
 * @public
 */
export const STROKE_WIDTH = '2.7';

/**
 * A circle as path data.
 *
 * @method circle
 * @param {Number} cx
 * @param {Number} cy
 * @param {Number} r
 * @return {String}
 * @private
 */
function circle(cx, cy, r) {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
}

const RING = circle(12, 12, 8.5);
const SQUARE = 'M4 4h16v16H4z';
const FILE = 'M6 3h8l5 5v13H6zM14 3v5h5';
const BELL = 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4';
const HEART = 'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z';
const THUMB = 'M7 11v9H4v-9zM7 11l4-7a2 2 0 0 1 3 2l-1 4h6a2 2 0 0 1 2 2.3l-1.2 6A2 2 0 0 1 17.8 20H7';
const FLIP = 'matrix(1 0 0 -1 0 24)';
const BOOKMARK = 'M6 3h12v18l-6-5-6 5z';
const FLAG = 'M5 21V4M5 4h12l-2 4 2 4H5';
const CALENDAR = 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4';
const PILL = 'M7 7h10a5 5 0 0 1 0 10H7A5 5 0 0 1 7 7z';
const EYE = `M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z${circle(12, 12, 3)}`;
const LOOKING_GLASS = `${circle(11, 11, 6)}M15.5 15.5L20 20`;
const COG = `${circle(12, 12, 3)}M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2`;
const TRASH = 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6';
const COMMENTS = 'M3 4h12v9H8l-5 4zM18 8h3v12l-4-3H9v-1';

/**
 * The drawings, keyed by icon name.
 *
 * @property ICONS
 * @type {Object<string, {d: string, fill?: string, transform?: string}>}
 * @public
 */
export const ICONS = {
  // Directions
  'angle-left': { d: 'M14 7l-5 5 5 5' },
  'angle-right': { d: 'M10 7l5 5-5 5' },
  'angle-down': { d: 'M7 10l5 5 5-5' },
  'angle-double-left': { d: 'M12 7l-5 5 5 5M18 7l-5 5 5 5' },
  'angle-double-right': { d: 'M6 7l5 5-5 5M12 7l5 5-5 5' },
  'angle-double-up': { d: 'M7 12l5-5 5 5M7 18l5-5 5 5' },
  'angle-double-down': { d: 'M7 6l5 5 5-5M7 12l5 5 5-5' },
  'chevron-left': { d: 'M15 5l-7 7 7 7' },
  'chevron-right': { d: 'M9 5l7 7-7 7' },
  'chevron-down': { d: 'M5 9l7 7 7-7' },
  'caret-down': { d: 'M7 10h10l-5 6z', fill: 'M7 10h10l-5 6z' },
  'caret-up': { d: 'M7 14h10l-5-6z', fill: 'M7 14h10l-5-6z' },
  'caret-left': { d: 'M14 7v10l-6-5z', fill: 'M14 7v10l-6-5z' },
  'caret-right': { d: 'M10 7v10l6-5z', fill: 'M10 7v10l6-5z' },
  'arrow-up': { d: 'M12 19V5M6 11l6-6 6 6' },
  'arrow-down': { d: 'M12 5v14M6 13l6 6 6-6' },
  'arrow-left': { d: 'M19 12H5M11 6l-6 6 6 6' },
  arrows: { d: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3' },
  'arrows-alt': { d: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M4 4l6 6M20 4l-6 6M20 20l-6-6M4 20l6-6' },
  expand: { d: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5' },
  compress: { d: 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5' },
  'level-up': { d: 'M5 20h9V5M9 9l5-5 5 5' },
  'external-link': { d: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6' },
  undo: { d: 'M9 4L4 9l5 5M4 9h10a6 6 0 0 1 0 12h-3' },
  refresh: { d: 'M20 11a8 8 0 0 0-14-4.5M4 4v5h5M4 13a8 8 0 0 0 14 4.5M20 20v-5h-5' },
  history: { d: 'M4 12a8 8 0 1 0 2.3-5.7M4 4v5h5M12 8v4l3 2' },

  // Sorting
  sort: { d: 'M8 9l4-4 4 4M8 15l4 4 4-4' },
  'sort-asc': { d: 'M6 15l6-6 6 6' },
  'sort-desc': { d: 'M6 9l6 6 6-6' },
  'sort-amount-asc': { d: 'M7 4v16M4 17l3 3 3-3M13 6h2M13 11h4M13 16h7' },
  'sort-amount-desc': { d: 'M7 4v16M4 17l3 3 3-3M13 6h7M13 11h4M13 16h2' },

  // Status and feedback
  times: { d: 'M6 6l12 12M18 6L6 18' },
  plus: { d: 'M12 5v14M5 12h14' },
  minus: { d: 'M5 12h14' },
  check: { d: 'M5 12l5 5 9-10' },
  circle: { d: RING, fill: RING },
  'circle-o': { d: RING },
  'dot-circle-o': { d: RING, fill: circle(12, 12, 3) },
  'check-circle': { d: `${RING}M8 12l3 3 5-6` },
  'times-circle': { d: `${RING}M9 9l6 6M15 9l-6 6` },
  'info-circle': { d: `${RING}M12 11v5M12 8h.01` },
  'exclamation-circle': { d: `${RING}M12 7.5v5M12 16h.01` },
  'exclamation-triangle': { d: 'M12 4l9 16H3zM12 10v4M12 17h.01' },
  ban: { d: `${RING}M6 6l12 12` },
  bullseye: { d: `${RING}${circle(12, 12, 4)}`, fill: circle(12, 12, 1) },
  'square-o': { d: SQUARE },
  'check-square': { d: `${SQUARE}M8 12l3 3 5-6` },
  'minus-square-o': { d: `${SQUARE}M8 12h8` },
  'toggle-off': { d: `${PILL}${circle(7, 12, 2.5)}` },
  'toggle-on': { d: PILL, fill: circle(17, 12, 2.5) },
  spinner: {
    d: 'M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1',
  },
  'circle-o-notch': { d: 'M15 4.1A8.5 8.5 0 1 1 9 4.1' },
  'clock-o': { d: `${RING}M12 7v5l3 2` },
  'hourglass-half': { d: 'M6 3h12M6 21h12M7 3v3l5 6 5-6V3M7 21v-3l5-6 5 6v3', fill: 'M9 19.5l3-3 3 3z' },

  // Actions and tools
  bars: { d: 'M4 6h16M4 12h16M4 18h16' },
  'ellipsis-v': { d: 'M12 5h.01M12 12h.01M12 19h.01', fill: `${circle(12, 5, 1.6)}${circle(12, 12, 1.6)}${circle(12, 19, 1.6)}` },
  filter: { d: 'M4 5h16l-6 8v6l-4-2v-4z' },
  search: { d: LOOKING_GLASS },
  'search-plus': { d: `${LOOKING_GLASS}M8.5 11h5M11 8.5v5` },
  'search-minus': { d: `${LOOKING_GLASS}M8.5 11h5` },
  sliders: { d: `M4 7h10M18 7h2M4 17h4M12 17h8${circle(16, 7, 2)}${circle(10, 17, 2)}` },
  cog: { d: COG },
  cogs: {
    d: `${circle(9, 9, 2.5)}M9 3.5v2M9 12.5v2M3.5 9h2M12.5 9h2M5.1 5.1l1.4 1.4M11.5 11.5l1.4 1.4M5.1 12.9l1.4-1.4M11.5 6.5l1.4-1.4${circle(17, 17, 2)}M17 13v1.5M17 19.5V21M13 17h1.5M19.5 17H21`,
  },
  wrench: { d: 'M14.5 4a5 5 0 0 0-4.6 6.9L4 16.8 7.2 20l5.9-5.9A5 5 0 0 0 20 9.5l-3 3-3.5-1-1-3.5 3-3z' },
  trash: { d: TRASH },
  pencil: { d: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4' },
  edit: { d: 'M11 4H4v16h16v-7M18 3l3 3-9 9H9v-3z' },
  download: { d: 'M12 4v11M7 10l5 5 5-5M4 20h16' },
  'cloud-download': { d: 'M7 18a5 5 0 0 1-.5-10 6 6 0 0 1 11.5 1.5A4 4 0 0 1 17 18M12 11v9M9 17l3 3 3-3' },
  'paper-plane': { d: 'M21 3L3 10l7 3 3 7zM10 13L21 3' },
  paperclip: { d: 'M20 11l-8.5 8.5a5 5 0 0 1-7-7L13 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L14 7' },
  link: { d: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1' },
  'chain-broken': { d: 'M15 7l1-1a3.5 3.5 0 0 1 5 5l-1 1M9 17l-1 1a3.5 3.5 0 0 1-5-5l1-1M8 3v3M3 8h3M16 21v-3M21 16h-3' },
  play: { d: 'M7 4l13 8-13 8z' },
  'floppy-o': { d: 'M4 4h13l3 3v13H4zM8 4v5h8V4M7 20v-6h10v6' },
  archive: { d: 'M3 4h18v4H3zM5 8v12h14V8M10 12h4' },
  lock: { d: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4' },
  unlock: { d: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 7.5-2' },
  key: { d: `${circle(8, 15, 4)}M11 12l9-9M16 7l3 3M14 9l2 2` },
  eye: { d: EYE },
  'eye-slash': { d: `${EYE}M4 4l16 16` },
  plug: { d: 'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4' },
  bolt: { d: 'M13 2L4 14h7l-1 8 9-12h-7z' },
  'moon-o': { d: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z' },
  'sun-o': { d: `${circle(12, 12, 4)}M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8` },

  // People and communication
  user: { d: `${circle(12, 8, 4)}M4 21a8 8 0 0 1 16 0` },
  users: { d: `${circle(9, 8, 3.5)}M2 20a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M18 13.5a7 7 0 0 1 4 6.5` },
  android: { d: 'M6 9h12v10H6zM12 5v4M9 13v1M15 13v1' },
  bell: { d: BELL, fill: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z' },
  'bell-o': { d: BELL },
  'bell-slash-o': { d: `${BELL}M4 4l16 16` },
  'comment-o': { d: 'M4 5h16v11H9l-5 4z' },
  comments: { d: COMMENTS },
  envelope: { d: 'M3 5h18v14H3zM3 6l9 7 9-7' },
  inbox: { d: 'M4 13l2-8h12l2 8v6H4zM4 13h5l1 3h4l1-3h5' },
  at: { d: `${circle(12, 12, 4)}M16 8v5a2.5 2.5 0 0 0 5 0v-1a9 9 0 1 0-3.5 7.1` },
  heart: { d: HEART, fill: HEART },
  'heart-o': { d: HEART },
  'thumbs-o-up': { d: THUMB },
  'thumbs-up': { d: THUMB, fill: THUMB },
  'thumbs-o-down': { d: THUMB, transform: FLIP },
  'thumbs-down': { d: THUMB, fill: THUMB, transform: FLIP },
  language: { d: 'M3 5h10M8 3v2M5 5c1 4 4 7 7 8M11 5c-1 4-4 7-7 8M13 21l4-9 4 9M14.5 18h5' },
  'birthday-cake': {
    d: 'M4 21h16v-8H4zM4 16c2 1.5 4 1.5 5.3 0s4-1.5 5.4 0 4 1.5 5.3 0M8 13V9M12 13V9M16 13V9M8 5.5v.01M12 5.5v.01M16 5.5v.01',
  },
  'graduation-cap': { d: 'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5M22 9v6' },
  certificate: { d: `${circle(12, 9, 5)}M9 13.5L7.5 21l4.5-2.5 4.5 2.5-1.5-7.5` },

  // Work items and places
  bookmark: { d: BOOKMARK, fill: BOOKMARK },
  'bookmark-o': { d: BOOKMARK },
  flag: { d: FLAG, fill: 'M5 4h12l-2 4 2 4H5z' },
  'flag-o': { d: FLAG },
  tag: { d: `M3 3h8l10 10-8 8L3 11z${circle(7.5, 7.5, 1.5)}` },
  tags: { d: `M2 4h7l9 9-7 7-9-9zM12 4l9 9-5 5${circle(6, 8, 1.3)}` },
  ticket: { d: 'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10' },
  tasks: { d: 'M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M11 6h9M11 12h9M11 18h9' },
  bug: {
    d: 'M8 8h8v6a4 4 0 0 1-8 0zM9 8a3 3 0 0 1 6 0M4 10l4 1M20 10l-4 1M3 15h5M21 15h-5M5 20l3.5-2.5M19 20l-3.5-2.5M12 11v8',
  },
  briefcase: { d: 'M3 8h18v11H3zM8 8V5h8v3' },
  book: { d: 'M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14' },
  'calendar-o': { d: CALENDAR },
  calendar: { d: `${CALENDAR}M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01` },
  'calendar-times-o': { d: `${CALENDAR}M10 13l4 4M14 13l-4 4` },
  dashboard: { d: 'M4 14a8 8 0 0 1 16 0M12 14l4-4M3 18h18' },
  gantt: { d: 'M4 4h8v3H4zM8 10.5h10v3H8zM12 17h8v3h-8z' },
  columns: { d: 'M4 4h16v16H4zM12 4v16' },
  'th-large': { d: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
  cubes: { d: 'M12 3l7 4v8l-7 4-7-4V7zM5 7l7 4 7-4M12 11v8' },
  sitemap: { d: 'M10 3h4v4h-4zM3 17h4v4H3zM10 17h4v4h-4zM17 17h4v4h-4zM12 7v10M5 17v-4h14v4' },
  'object-group': { d: 'M3 4h18v16H3zM6 7h7v6H6zM11 11h7v6h-7z' },
  'code-fork': { d: `${circle(6, 5, 2)}${circle(18, 5, 2)}${circle(12, 19, 2)}M6 7v2a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V7M12 12v5` },
  code: { d: 'M8 7l-5 5 5 5M16 7l5 5-5 5' },
  'lightbulb-o': { d: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5V16h8v-2.5A6 6 0 0 0 12 3z' },
  diamond: { d: 'M6 4h12l4 5-10 12L2 9zM2 9h20' },
  font: { d: 'M5 20L12 4l7 16M8 14h8' },
  bold: { d: 'M7 4h6a4 4 0 0 1 0 8H7zM7 12h7a4 4 0 0 1 0 8H7z' },
  italic: { d: 'M10 4h8M6 20h8M15 4L9 20' },
  'list-ul': { d: `M9 6h12M9 12h12M9 18h12${circle(4, 6, 1)}${circle(4, 12, 1)}${circle(4, 18, 1)}` },
  'list-ol': { d: 'M10 6h11M10 12h11M10 18h11M4 5l1.5-1V9M4 14.5a1.5 1.5 0 1 1 3 0c0 1-3 2-3 3.5h3' },
  table: { d: 'M3 5h18v14H3zM3 10h18M3 15h18M9 5v14M15 5v14' },
  'folder-open': { d: 'M3 19V5h6l2 2h8v3M3 19l3-9h16l-3 9z' },
  'picture-o': { d: `M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6${circle(16, 9, 1.5)}` },

  // Files
  'file-o': { d: FILE },
  'file-text-o': { d: `${FILE}M9 12h7M9 15h7M9 18h5` },
  'files-o': { d: 'M9 7h6l4 4v10H9zM15 7v4h4M6 17V4h7l2 2' },
  'file-archive-o': { d: `${FILE}M10 6h1M10 9h1M10 12h1M9.5 15h2v3h-2z` },
  'file-audio-o': { d: `${FILE}M10.5 17.5V12l4-1v5.5${circle(9.3, 17.5, 1.2)}${circle(13.3, 16.5, 1.2)}` },
  'file-code-o': { d: `${FILE}M10 12l-2 2.5 2 2.5M14 12l2 2.5-2 2.5` },
  'file-excel-o': { d: `${FILE}M9 12l5 6M14 12l-5 6` },
  'file-image-o': { d: `${FILE}M8 18l3-4 2 2 1.5-1.5L17 18z${circle(10, 11, 1)}` },
  'file-pdf-o': { d: `${FILE}M9 18v-6h2a2 2 0 0 1 0 4H9` },
  'file-powerpoint-o': { d: `${FILE}M10 18v-6h2.5a2 2 0 0 1 0 4H10` },
  'file-video-o': { d: `${FILE}M8.5 12h5v5h-5zM13.5 13.5l3-1.5v5l-3-1.5` },
  'file-word-o': { d: `${FILE}M8 12l1.5 6 2.5-4.5 2.5 4.5L16 12` },

  // Services (simplified line marks, not the brand logos)
  github: {
    d: 'M9.5 20v-3c0-1 .3-1.6.8-2-2.8-.3-4.8-1.5-4.8-4.6 0-1 .3-1.8 1-2.5-.2-.6-.2-1.5.1-2.4 0 0 .9-.3 2.6 1a8 8 0 0 1 5.6 0c1.7-1.3 2.6-1 2.6-1 .3.9.3 1.8.1 2.4.7.7 1 1.5 1 2.5 0 3.1-2 4.3-4.8 4.6.5.4.8 1.1.8 2V20',
  },
  gitlab: { d: 'M12 21L3 13l2-9 3 7h8l3-7 2 9z' },
  linkedin: { d: 'M4 4h16v16H4zM8 10v7M8 7v.01M12 17v-7M12 13a2.5 2.5 0 0 1 5 0v4' },
  skype: {
    d: `${RING}M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2 0 2.8 6 1.4 6 4 0 1.2-1.3 2-3 2-1.5 0-2.6-.6-3-1.6`,
  },
  slack: { d: 'M9 3v18M15 3v18M3 9h18M3 15h18' },
};

/**
 * What an unknown name draws: a box with a question mark, so a missing icon is seen rather than left blank.
 *
 * @property FALLBACK
 * @type {{d: string}}
 * @public
 */
export const FALLBACK = { d: 'M4 4h16v16H4zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.5v.7M12 17h.01' };

/**
 * Font Awesome synonyms drawn with another icon's drawing.
 *
 * @property ALIASES
 * @type {Object<string, string>}
 * @public
 */
export const ALIASES = {
  'trash-o': 'trash',
  warning: 'exclamation-triangle',
  'comments-o': 'comments',
};

/**
 * The drawing for an icon name, following aliases; `null` when the set has no such icon.
 *
 * @method iconGlyph
 * @param {String} name The bare icon name
 * @return {Object|null}
 * @public
 */
export function iconGlyph(name) {
  let key = Object.prototype.hasOwnProperty.call(ALIASES, name) ? ALIASES[name] : name;

  return Object.prototype.hasOwnProperty.call(ICONS, key) ? ICONS[key] : null;
}
